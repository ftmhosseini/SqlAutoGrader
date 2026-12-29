const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onCall, onRequest } = require("firebase-functions/v2/https");
const { defineString } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
const Stripe = require("stripe");

initializeApp();
const db = getFirestore();

// Values come from functions/.env (STRIPE_SECRET_KEY, STRIPE_TEACHER_PRICE_ID, STRIPE_WEBHOOK_SECRET)
const STRIPE_SECRET_KEY = defineString("STRIPE_SECRET_KEY");
const STRIPE_TEACHER_PRICE_ID = defineString("STRIPE_TEACHER_PRICE_ID");
const STRIPE_STUDENT_PRICE_ID = defineString("STRIPE_STUDENT_PRICE_ID");
const STRIPE_WEBHOOK_SECRET = defineString("STRIPE_WEBHOOK_SECRET");

/* ---------------------------------------------------------------------------
 * Push notifications (existing)
 * ------------------------------------------------------------------------- */
exports.sendPushNotification = onDocumentCreated("notification_queue/{docId}", async (event) => {
  const data = event.data?.data();
  if (!data || data.sent) return;

  const { userIds, title, body } = data;
  if (!userIds?.length) return;

  const tokens = [];
  for (const uid of userIds) {
    const snap = await db.doc(`fcm_tokens/${uid}`).get();
    if (snap.exists) tokens.push(snap.data().token);
  }

  if (!tokens.length) {
    await event.data.ref.update({ sent: true, error: "no_tokens" });
    return;
  }

  const message = {
    notification: { title, body },
    tokens,
  };

  const response = await getMessaging().sendEachForMulticast(message);
  await event.data.ref.update({ sent: true, successCount: response.successCount, failureCount: response.failureCount });
});

/* ---------------------------------------------------------------------------
 * Stripe subscription
 * ------------------------------------------------------------------------- */

// Teacher clicks "Upgrade" -> client calls this -> returns a Stripe Checkout URL
exports.createCheckoutSession = onCall(async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new Error("unauthenticated");

  const origin = req.data?.origin || "";
  if (!/^https?:\/\//.test(origin)) throw new Error("invalid origin");

  const stripe = new Stripe(STRIPE_SECRET_KEY.value());

  // Reuse the Stripe customer if this teacher already has one
  const userSnap = await db.doc(`users/${uid}`).get();
  const userData = userSnap.data() || {};
  let customerId = userData.stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: req.auth.token?.email || userData.email,
      metadata: { firebaseUid: uid },
    });
    customerId = customer.id;
    await userSnap.ref.update({ stripe_customer_id: customerId });
  }

  // planType: 'teacher' (default) | 'student'
  const planType = req.data?.planType === "student" ? "student" : "teacher";
  const priceId = planType === "student"
    ? STRIPE_STUDENT_PRICE_ID.value()
    : STRIPE_TEACHER_PRICE_ID.value();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: uid,
    line_items: [{ price: priceId, quantity: 1 }],
    metadata: { firebaseUid: uid, planType },
    subscription_data: { metadata: { firebaseUid: uid, planType } },
    success_url: `${origin}/dashboard/profile?upgraded=1&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/dashboard/profile?canceled=1`,
  });

  return { url: session.url };
});

// Teacher clicks "Manage subscription" -> Stripe billing portal (cancel/update card)
exports.createBillingPortalSession = onCall(async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new Error("unauthenticated");

  const origin = req.data?.origin || "";
  if (!/^https?:\/\//.test(origin)) throw new Error("invalid origin");

  const userSnap = await db.doc(`users/${uid}`).get();
  const customerId = userSnap.data()?.stripe_customer_id;
  if (!customerId) throw new Error("no stripe customer for this user");

  const stripe = new Stripe(STRIPE_SECRET_KEY.value());
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${origin}/dashboard/profile`,
  });

  return { url: session.url };
});

// Stripe webhook -> source of truth for the user's plan
exports.stripeWebhook = onRequest(async (req, res) => {
  const stripe = new Stripe(STRIPE_SECRET_KEY.value());

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.rawBody,
      req.headers["stripe-signature"],
      STRIPE_WEBHOOK_SECRET.value(),
    );
  } catch (e) {
    console.error("stripe webhook signature verification failed:", e.message);
    res.status(400).send(`Webhook Error: ${e.message}`);
    return;
  }

  // Idempotency: skip events we already processed
  const eventId = `stripe_${event.id}`;
  const eventRef = db.doc(`stripe_events/${eventId}`);
  if ((await eventRef.get()).exists()) {
    res.status(200).send("already processed");
    return;
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const uid = session.metadata?.firebaseUid || session.client_reference_id;
        const planType = session.metadata?.planType || "teacher";
        if (uid) {
          const update = planType === "student"
            ? { student_plan: "premium", plan_updated_on: new Date(), student_stripe_subscription_id: session.subscription || null }
            : { plan: "pro", plan_updated_on: new Date(), stripe_subscription_id: session.subscription || null };
          await db.doc(`users/${uid}`).update(update);
        }
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object;
        const uid = sub.metadata?.firebaseUid;
        const planType = sub.metadata?.planType || "teacher";
        const active = sub.status === "active" || sub.status === "trialing";
        if (uid) {
          const update = planType === "student"
            ? {
                student_plan: active ? "premium" : "free",
                student_plan_expires_on: active && sub.current_period_end ? new Date(sub.current_period_end * 1000) : null,
                plan_updated_on: new Date(),
                student_stripe_subscription_id: active ? sub.id : null,
              }
            : {
                plan: active ? "pro" : "free",
                plan_expires_on: active && sub.current_period_end ? new Date(sub.current_period_end * 1000) : null,
                plan_updated_on: new Date(),
                stripe_subscription_id: active ? sub.id : null,
              };
          await db.doc(`users/${uid}`).update(update);
        }
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object;
        const uid = invoice.metadata?.firebaseUid || invoice.subscription_details?.metadata?.firebaseUid;
        const planType = invoice.metadata?.planType || invoice.subscription_details?.metadata?.planType || "teacher";
        const periodEnd = invoice.lines?.data?.[0]?.period?.end;
        if (uid && periodEnd) {
          const update = planType === "student"
            ? { student_plan: "premium", student_plan_expires_on: new Date(periodEnd * 1000), plan_updated_on: new Date() }
            : { plan: "pro", plan_expires_on: new Date(periodEnd * 1000), plan_updated_on: new Date() };
          await db.doc(`users/${uid}`).update(update);
        }
        break;
      }

      default:
        break;
    }

    await eventRef.set({ type: event.type, created: new Date() });
    res.status(200).send("ok");
  } catch (e) {
    console.error("stripe webhook handling failed:", e.message);
    res.status(500).send("internal error");
  }
});
