import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { httpsCallable } from "firebase/functions";
import { functions } from "../../firebase";
import userSession from "../../components/services/UserSession";
import { getStudentPlan } from "../../components/model/subscriptions";

function StudentSubscriptionSection() {
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [searchParams] = useSearchParams();

  const load = async () => {
    const uid = userSession.uid;
    if (!uid) return;
    const p = await getStudentPlan(uid);
    setPlan(p);
  };

  useEffect(() => {
    if (searchParams.get("upgraded")) {
      setNotice("Payment received — confirming your Student Plan...");
      load();
      const t = window.setTimeout(load, 5000);
      return () => window.clearTimeout(t);
    }
    if (searchParams.get("canceled")) {
      setNotice("Checkout canceled — you are still on the Free plan.");
    }
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startCheckout = async () => {
    setBusy(true);
    setNotice("");
    try {
      const createCheckout = httpsCallable(functions, "createCheckoutSession");
      const { data } = await createCheckout({
        origin: window.location.origin,
        planType: "student",
      });
      window.location.href = data.url;
    } catch (e) {
      setNotice("Could not start checkout: " + (e.message || "unknown error"));
      setBusy(false);
    }
  };

  const openBillingPortal = async () => {
    setBusy(true);
    setNotice("");
    try {
      const openPortal = httpsCallable(functions, "createBillingPortalSession");
      const { data } = await openPortal({ origin: window.location.origin });
      window.location.href = data.url;
    } catch (e) {
      setNotice("Could not open billing portal: " + (e.message || "unknown error"));
      setBusy(false);
    }
  };

  if (!plan) return null;

  return (
    <div className="profile-card mt-4">
      <div className="profile-header">
        <h2>SQL Tutor</h2>
        <p className="profile-role">{plan.isPremium ? "STUDENT PREMIUM" : "FREE PLAN"}</p>
      </div>

      {notice && <div className="alert alert-info small mx-3 mt-2 mb-0">{notice}</div>}

      <div className="profile-info">
        {plan.isPremium ? (
          <>
            <div className="info-item">
              <label>Status</label>
              <span className="text-success font-weight-bold">Active</span>
            </div>
            {plan.expiresOn > 0 && (
              <div className="info-item">
                <label>Current period ends</label>
                <span>{new Date(plan.expiresOn).toLocaleDateString("en-CA")}</span>
              </div>
            )}
            <div className="info-item">
              <label>Quiz generations</label>
              <span>Unlimited</span>
            </div>
            <button
              className="btn btn-outline-primary btn-sm mt-2"
              onClick={openBillingPortal}
              disabled={busy}
            >
              {busy ? "Please wait..." : "Manage Subscription"}
            </button>
          </>
        ) : (
          <>
            <div className="info-item">
              <label>Quiz generations</label>
              <span>1 per session (8 questions)</span>
            </div>
            <div className="info-item">
              <label>Student Premium includes</label>
              <span>Unlimited quiz generations in SQL Tutor</span>
            </div>
            <button
              className="btn btn-success btn-sm mt-2"
              onClick={startCheckout}
              disabled={busy}
            >
              {busy ? "Redirecting to checkout..." : "Upgrade to Student Premium"}
            </button>
          </>
        )}
        <p className="small text-muted mt-3 mb-0">
          Free plan allows one quiz generation (8 questions) per session in the SQL Tutor.
        </p>
      </div>
    </div>
  );
}

export default StudentSubscriptionSection;
