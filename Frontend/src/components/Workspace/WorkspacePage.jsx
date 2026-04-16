// components/Workspace/WorkspacePage.jsx
import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import {
  ArrowLeft, Plus, CheckCircle, Clock, AlertCircle, Send, X,
  ChevronDown, ChevronUp, DollarSign, Calendar, Layers,
  MessageSquare, Edit2, Trash2, ExternalLink, FileText,
  Briefcase, BarChart2, Flag, RotateCcw, Star,
  CreditCard, TrendingUp, Zap, Lock, ShieldCheck,
} from "lucide-react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import {
  getWorkspaceAction, addMilestoneAction, editMilestoneAction,
  deleteMilestoneAction, startMilestoneAction, submitMilestoneAction,
  approveMilestoneAction, rejectMilestoneAction, completeProjectAction,
  createPaymentIntentAction, confirmPaymentAction,
  reviewFreelancerAction, reviewClientAction,
} from "../../actions/workspaceAction";
import { getOrCreateChatAction } from "../../actions/chatAction";
import SpinLoader from "../layout/SpinLoader";

const stripePromise = loadStripe(
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "pk_test_REPLACE_WITH_YOUR_KEY"
);

/* ─── helpers ──────────────────────────────────────────────────────────────── */
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" }) : "—";
const progressPct = (ms=[]) =>
  ms.length ? Math.round(ms.filter(m=>m.status==="approved").length/ms.length*100) : 0;
const earnedSoFar = (ms=[]) =>
  ms.filter(m=>m.status==="approved").reduce((a,m)=>a+(m.amount||0),0);
const totalMs = (ms=[]) => ms.reduce((a,m)=>a+(m.amount||0),0);

/* ─── configs ──────────────────────────────────────────────────────────────── */
const MS_CFG = {
  pending:       { color:"#94a3b8", glow:"rgba(148,163,184,.15)", border:"rgba(148,163,184,.2)",  label:"Pending",      icon:Clock       },
  "in-progress": { color:"#818cf8", glow:"rgba(99,102,241,.2)",   border:"rgba(99,102,241,.35)",  label:"In Progress",  icon:BarChart2   },
  submitted:     { color:"#c084fc", glow:"rgba(168,85,247,.2)",   border:"rgba(168,85,247,.4)",   label:"Under Review", icon:Send        },
  approved:      { color:"#4ade80", glow:"rgba(34,197,94,.2)",    border:"rgba(34,197,94,.35)",   label:"Approved",     icon:CheckCircle },
  rejected:      { color:"#f87171", glow:"rgba(239,68,68,.2)",    border:"rgba(239,68,68,.3)",    label:"Revision",     icon:AlertCircle },
};
const PS_CFG = {
  "in-progress": { color:"#a5b4fc", bg:"rgba(99,102,241,.1)",  border:"rgba(99,102,241,.3)",  dot:"#6366f1", label:"In Progress" },
  completed:     { color:"#4ade80", bg:"rgba(34,197,94,.1)",   border:"rgba(34,197,94,.3)",   dot:"#22c55e", label:"Completed"   },
  cancelled:     { color:"#fca5a5", bg:"rgba(239,68,68,.1)",   border:"rgba(239,68,68,.2)",   dot:"#ef4444", label:"Cancelled"   },
  disputed:      { color:"#fdba74", bg:"rgba(249,115,22,.12)", border:"rgba(249,115,22,.3)",  dot:"#f97316", label:"Disputed"    },
};
const PAY_CFG = {
  unpaid:           { color:"#f87171", label:"Unpaid",    icon:"💳" },
  "escrow-funded":  { color:"#fbbf24", label:"In Escrow", icon:"🔒" },
  "partially-paid": { color:"#818cf8", label:"Partial",   icon:"⚡" },
  paid:             { color:"#4ade80", label:"Paid ✓",    icon:"✅" },
};

/* ─── global CSS ── */
const css = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Syne:wght@700;800&display=swap');

.skill-pill{
  background:rgba(99,102,241,0.13);
  border:1px solid rgba(99,102,241,0.22);
  color:#a5b4fc;
  border-radius:7px;
  padding:3px 11px;
  font-size:.75rem;
  font-weight:600;
}

textarea{ resize:none; }
textarea::placeholder, input::placeholder{ color:rgba(100,116,139,0.55); }
input[type="date"]::-webkit-calendar-picker-indicator{
  filter:invert(0.4) sepia(1) saturate(2) hue-rotate(200deg);
  opacity:.6;
}

.pfill{ transition:width .9s cubic-bezier(.4,0,.2,1); }

/* FIX 4: both tab states defined */
.tab-on{
  background:linear-gradient(135deg,rgba(99,102,241,.25),rgba(168,85,247,.15));
  border-color:rgba(99,102,241,.45)!important;
  color:#a5b4fc!important;
}
.tab-off{
  color:rgba(148,163,184,.6);
  background:none;
}

.ms-hover{ transition:border-color .2s,box-shadow .2s; }
.ms-hover:hover{
  border-color:rgba(129,140,248,.45);
  box-shadow:0 6px 26px rgba(99,102,241,.18);
}

.star-btn{ background:none;border:none;cursor:pointer;padding:2px;transition:transform .15s; }
.star-btn:hover{ transform:scale(1.2); }
`;

/* ─── shared atoms ─────────────────────────────────────────────────────────── */
const GBtn = ({ onClick, disabled, color="indigo", size="sm", children, full, type="button" }) => {
  const bg = {
    indigo: "linear-gradient(135deg,#6366f1,#a855f7)",
    green:  "linear-gradient(135deg,#22c55e,#16a34a)",
    red:    "linear-gradient(135deg,#ef4444,#dc2626)",
    purple: "linear-gradient(135deg,#a855f7,#7c3aed)",
    gold:   "linear-gradient(135deg,#f59e0b,#d97706)",
  }[color];
  const sh = {
    indigo: "rgba(99,102,241,.35)",
    green:  "rgba(34,197,94,.35)",
    red:    "rgba(239,68,68,.35)",
    purple: "rgba(168,85,247,.35)",
    gold:   "rgba(245,158,11,.35)",
  }[color];
  const py = size==="xs" ? "4px 10px" : size==="md" ? "10px 20px" : "7px 15px";
  return (
    <motion.button
      type={type}
      whileHover={!disabled ? { scale:1.03 } : {}}
      whileTap={!disabled   ? { scale:.96  } : {}}
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-1.5"
      style={{
        background:   disabled ? "rgba(30,27,75,.4)" : bg,
        padding:      py,
        borderRadius: 10,
        width:        full ? "100%" : undefined,
        justifyContent: full ? "center" : undefined,
        boxShadow:    disabled ? "none" : `0 0 16px ${sh}`,
        color:        disabled ? "rgba(148,163,184,.4)" : "#fff",
        fontSize:     ".82rem",
        fontWeight:   600,
        border:       "none",
        cursor:       disabled ? "not-allowed" : "pointer",
      }}>
      {children}
    </motion.button>
  );
};

const Ghost = ({ onClick, disabled, children, danger }) => (
  <motion.button
    whileHover={!disabled ? { scale:1.02 } : {}}
    whileTap={!disabled   ? { scale:.97  } : {}}
    onClick={onClick}
    disabled={disabled}
    className="flex items-center gap-1.5"
    style={{
      background:   danger ? "rgba(239,68,68,.08)"    : "rgba(99,102,241,.15)",
      border:       `1px solid ${danger ? "rgba(239,68,68,.25)" : "rgba(99,102,241,.35)"}`,
      padding:      "7px 14px",
      borderRadius: 10,
      color:        danger ? "#f87171" : "#a5b4fc",
      fontSize:     ".82rem",
      fontWeight:   600,
      cursor:       disabled ? "not-allowed" : "pointer",
      opacity:      disabled ? .6 : 1,
    }}>
    {children}
  </motion.button>
);

const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-2.5 mb-4">
    <div className="w-7 h-7 rounded-lg flex items-center justify-center"
      style={{ background:"rgba(99,102,241,0.15)" }}>
      <Icon size={13} style={{ color:"#818cf8" }} />
    </div>
    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">{title}</h3>
    <div className="flex-1 h-px"
      style={{ background:"linear-gradient(90deg,rgba(99,102,241,0.25),transparent)" }} />
  </div>
);

const Fld = ({ label, type="text", value, onChange, placeholder, min, required, rows }) => (
  <div>
    {label && (
      <label className="block text-xs font-semibold uppercase tracking-widest mb-2"
        style={{ color:"rgba(148,163,184,0.55)" }}>
        {label}
      </label>
    )}
    {rows
      ? <textarea
          value={value} onChange={onChange} placeholder={placeholder} rows={rows}
          className="w-full px-4 py-3 outline-none text-slate-200 text-sm font-medium"
          style={{ background:"rgba(30,27,75,0.55)", border:"1px solid rgba(99,102,241,0.2)", borderRadius:12 }}
        />
      : <input
          type={type} value={value} onChange={onChange} placeholder={placeholder}
          min={min} required={required}
          className="w-full px-4 py-3 outline-none text-slate-200 text-sm font-medium"
          style={{ background:"rgba(30,27,75,0.55)", border:"1px solid rgba(99,102,241,0.2)", borderRadius:12 }}
        />
    }
  </div>
);

const Modal = ({ open, onClose, title, icon: Icon, children }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
        onClick={onClose}
        // FIX 6: z-50 instead of z-60 (z-60 is not a default Tailwind class)
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background:"rgba(0,0,0,.75)", backdropFilter:"blur(8px)" }}>
        <motion.div
          initial={{ scale:.92, opacity:0 }} animate={{ scale:1, opacity:1 }}
          exit={{ scale:.92, opacity:0 }} transition={{ duration:.2 }}
          onClick={e => e.stopPropagation()}
          className="w-full overflow-y-auto"
          style={{
            maxWidth:500, maxHeight:"90vh",
            background:"rgba(12,11,26,0.98)",
            border:"1px solid rgba(99,102,241,0.3)",
            borderRadius:20, padding:24,
          }}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              {Icon && (
                <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ background:"rgba(99,102,241,0.15)" }}>
                  <Icon size={13} style={{ color:"#818cf8" }} />
                </div>
              )}
              <h3 className="text-sm font-bold uppercase tracking-widest text-slate-300">{title}</h3>
              <div className="flex-1 h-px"
                style={{ background:"linear-gradient(90deg,rgba(99,102,241,0.3),transparent)" }} />
            </div>
            <button onClick={onClose}
              style={{ background:"rgba(99,102,241,.1)", border:"1px solid rgba(99,102,241,.2)",
                borderRadius:8, padding:"4px 8px", color:"#a5b4fc", cursor:"pointer" }}>
              <X size={14} />
            </button>
          </div>
          {children}
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

const Stars = ({ value, onChange, size=28 }) => (
  <div className="flex gap-1.5">
    {[1,2,3,4,5].map(n => (
      <button key={n} className="star-btn" onClick={() => onChange(n)} type="button">
        <Star size={size}
          fill={n <= value ? "#fbbf24" : "none"}
          stroke={n <= value ? "#fbbf24" : "rgba(148,163,184,.4)"} />
      </button>
    ))}
  </div>
);

/* ═══ STRIPE CHECKOUT FORM ═══════════════════════════════════════════════════ */
function StripeCheckoutForm({ project, clientSecret, dispatch, projectId, onSuccess }) {
  const stripe   = useStripe();
  const elements = useElements();
  const [busy,    setBusy]    = useState(false);
  const [cardErr, setCardErr] = useState("");
  const [focused, setFocused] = useState("");

  const elStyle = (f) => ({
    background: "rgba(30,27,75,0.55)",
    border:     `1px solid ${f ? "rgba(99,102,241,.6)" : "rgba(99,102,241,.2)"}`,
    borderRadius: 12,
    padding:    "13px 14px",
    transition: "border-color .2s",
  });

  const SOPTS = {
    style:{
      base:{ color:"#e2e8f0", fontFamily:"'DM Sans',sans-serif", fontSize:"15px",
        "::placeholder":{ color:"rgba(100,116,139,.55)" } },
      invalid:{ color:"#f87171" },
    },
  };

  const handlePay = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true); setCardErr("");
    const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
      payment_method: { card: elements.getElement(CardNumberElement) },
    });
    if (error) {
  setCardErr(error.message);
  setBusy(false);
  return;
}

if (paymentIntent.status === "succeeded") {
  const r = await dispatch(confirmPaymentAction(projectId, paymentIntent.id));

  if (r.success) {
    await dispatch(getWorkspaceAction(projectId)); 
    toast.success("Payment successful! 💰");
    onSuccess();
  } else {
    toast.error(r.message || "Backend update failed");
  }
}

setBusy(false);
  };

  return (
    <form onSubmit={handlePay} className="space-y-4">
      <div className="rounded-xl p-4"
        style={{ background:"rgba(30,27,75,0.5)", border:"1px solid rgba(99,102,241,.2)" }}>
        <div className="flex justify-between mb-1.5">
          <span className="text-slate-500 text-xs font-semibold uppercase tracking-widest">Paying to</span>
          <span className="text-slate-200 font-bold text-sm">{project.selectedFreelancer?.name}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500 text-xs font-semibold uppercase tracking-widest">Amount</span>
          {/* FIX 3: use project.budget consistently since contract state was unused */}
          <span className="font-bold text-base" style={{ color:"#818cf8" }}>₹{(project?.contract?.agreedAmount || project?.budget || 0).toLocaleString()}</span>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-widest mb-2"
            style={{ color:"rgba(148,163,184,0.55)" }}>Card Number</label>
          <div style={elStyle(focused === "num")}>
            <CardNumberElement options={SOPTS} onFocus={() => setFocused("num")} onBlur={() => setFocused("")} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color:"rgba(148,163,184,0.55)" }}>Expiry</label>
            <div style={elStyle(focused === "exp")}>
              <CardExpiryElement options={SOPTS} onFocus={() => setFocused("exp")} onBlur={() => setFocused("")} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color:"rgba(148,163,184,0.55)" }}>CVC</label>
            <div style={elStyle(focused === "cvc")}>
              <CardCvcElement options={SOPTS} onFocus={() => setFocused("cvc")} onBlur={() => setFocused("")} />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl px-4 py-3"
        style={{ background:"rgba(30,27,75,0.5)", border:"1px solid rgba(99,102,241,.15)" }}>
        <p className="text-xs font-bold mb-1" style={{ color:"rgba(148,163,184,.65)" }}>🧪 Test Card Details</p>
        <p className="font-mono text-xs" style={{ color:"rgba(148,163,184,.5)" }}>
          4242 4242 4242 4242 · 12/26 · 123
        </p>
      </div>

      {cardErr && (
        <div className="rounded-xl px-4 py-3"
          style={{ background:"rgba(239,68,68,.07)", border:"1px solid rgba(239,68,68,.25)" }}>
          <p className="text-xs" style={{ color:"#f87171" }}>{cardErr}</p>
        </div>
      )}

      <div className="flex items-center gap-2">
        <ShieldCheck size={13} style={{ color:"#4ade80" }} />
        <span className="text-xs" style={{ color:"rgba(148,163,184,.5)" }}>
          Secured by Stripe · PCI DSS compliant · Card details never touch our servers
        </span>
      </div>

      <GBtn type="submit" disabled={!stripe || busy} color="gold" size="md" full>
        <CreditCard size={14} />{busy ? "Processing…" : `Pay ₹${(project?.contract?.agreedAmount || project?.budget || 0).toLocaleString()}`}
      </GBtn>
    </form>
  );
}

/* ─── Payment Panel ─────────────────────────────────────────────────────────── */
function PaymentPanel({ project, projectId, dispatch }) {
  const [step,         setStep]         = useState("idle");
  const [clientSecret, setClientSecret] = useState(null);
  const [loading,      setLoading]      = useState(false);

  if (project.paymentStatus === "paid") return (
    <div className="text-center rounded-2xl p-6"
      style={{ background:"rgba(34,197,94,.06)", border:"1px solid rgba(34,197,94,.25)" }}>
      <div className="text-4xl mb-2">✅</div>
      <p className="font-bold text-sm mb-1" style={{ color:"#4ade80" }}>Payment Complete</p>
      <p className="text-xs" style={{ color:"rgba(148,163,184,.6)" }}>
        {/* FIX 3: use project.budget consistently */}
        ₹{(project?.contract?.agreedAmount || project?.budget || 0).toLocaleString()} paid to {project.selectedFreelancer?.name}
      </p>
    </div>
  );

  if (step === "card" && clientSecret) return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => setStep("idle")}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg"
          style={{ background:"rgba(99,102,241,.1)", border:"1px solid rgba(99,102,241,.2)", color:"#a5b4fc" }}>
          ← Back
        </button>
        <p className="text-slate-200 font-bold text-sm">Enter Card Details</p>
      </div>
      <Elements stripe={stripePromise} options={{ clientSecret }}>
        <StripeCheckoutForm project={project} clientSecret={clientSecret}
          dispatch={dispatch} projectId={projectId} onSuccess={() => setStep("done")} />
      </Elements>
    </div>
  );

  if (step === "done") return (
    <div className="text-center rounded-2xl p-6"
      style={{ background:"rgba(34,197,94,.06)", border:"1px solid rgba(34,197,94,.25)" }}>
      <div className="text-4xl mb-2">🎉</div>
      <p className="font-bold text-sm" style={{ color:"#4ade80" }}>Payment Sent!</p>
    </div>
  );

  const pay = PAY_CFG[project.paymentStatus] || PAY_CFG.unpaid;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-slate-200 font-bold text-sm">Release Payment</p>
        <span className="text-xs font-bold" style={{ color: pay.color }}>{pay.icon} {pay.label}</span>
      </div>
      <p className="text-xs leading-relaxed" style={{ color:"rgba(148,163,184,.6)" }}>
        Project is complete. Click below to open the secure Stripe payment form.
      </p>
      <div className="rounded-xl p-4"
        style={{ background:"rgba(30,27,75,0.5)", border:"1px solid rgba(99,102,241,.18)" }}>
        <div className="flex justify-between mb-1.5">
          <span className="text-xs" style={{ color:"rgba(148,163,184,.6)" }}>Freelancer</span>
          <span className="text-slate-200 font-semibold text-xs">{project.selectedFreelancer?.name}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-xs" style={{ color:"rgba(148,163,184,.6)" }}>Amount</span>
          {/* FIX 3: use project.budget consistently */}
          <span className="font-bold" style={{ color:"#818cf8" }}>₹{(project?.contract?.agreedAmount || project?.budget || 0).toLocaleString()}</span>
        </div>
      </div>
      <GBtn disabled={loading} color="gold" size="md" full onClick={async () => {
        setLoading(true);
        const r = await dispatch(createPaymentIntentAction(projectId));
        setLoading(false);
        if (r.success) { setClientSecret(r.clientSecret); setStep("card"); }
        else toast.error(r.message || "Failed to initiate payment.");
      }}>
        <CreditCard size={14} />{loading ? "Preparing…" : `Pay ₹${(project?.contract?.agreedAmount || project?.budget || 0).toLocaleString()} via Stripe`}
      </GBtn>
    </div>
  );
}

/* ─── Review Panel ─────────────────────────────────────────────────────────── */
function ReviewPanel({ project, isClient, isFreelancer, onSubmitReview }) {
  const [rating,  setRating]  = useState(0);
  const [comment, setComment] = useState("");

  const Done = ({ review }) => (
    <div className="rounded-xl p-4"
      style={{ background:"rgba(34,197,94,.06)", border:"1px solid rgba(34,197,94,.2)" }}>
      <p className="font-bold text-xs mb-2" style={{ color:"#4ade80" }}>✅ Review Submitted</p>
      <div className="flex gap-1 mb-2">
        {[1,2,3,4,5].map(n => (
          <Star key={n} size={14}
            fill={n <= review.rating ? "#fbbf24" : "none"}
            stroke={n <= review.rating ? "#fbbf24" : "rgba(148,163,184,.3)"} />
        ))}
        <span className="font-bold text-xs ml-1.5" style={{ color:"#fbbf24" }}>{review.rating}/5</span>
      </div>
      {review.comment && <p className="text-xs leading-relaxed" style={{ color:"rgba(148,163,184,.7)" }}>{review.comment}</p>}
    </div>
  );

  const Form = ({ target }) => (
    <div className="space-y-4">
      <p className="text-slate-200 font-bold text-sm">⭐ Rate the {target}</p>
      <Stars value={rating} onChange={setRating} />
      <Fld value={comment} onChange={e => setComment(e.target.value)}
        placeholder="Share your experience…" rows={3} />
      <GBtn onClick={() => onSubmitReview({ rating, comment })} disabled={!rating} size="md" full>
        <Star size={13} />Submit Review
      </GBtn>
    </div>
  );

  if (isClient)     return project.isReviewedByClient     ? <Done review={project.clientReview}    /> : <Form target="Freelancer" />;
  if (isFreelancer) return project.isReviewedByFreelancer ? <Done review={project.freelancerReview}/> : <Form target="Client" />;
  return null;
}

/* ─── Milestone Card ───────────────────────────────────────────────────────── */
function MilestoneCard({ m, idx, isClient, isFreelancer, actionLoading, onAction }) {
  const [open, setOpen] = useState(false);
  const cfg     = MS_CFG[m.status] || MS_CFG.pending;
  const Icon    = cfg.icon;
  const daysLeft = m.dueDate
    ? Math.ceil((new Date(m.dueDate) - Date.now()) / 86400000)
    : null;

  return (
    <motion.div
      initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
      transition={{ duration:.3, delay: idx * .05 }}
      className="ms-hover rounded-2xl overflow-hidden"
      style={{ border:`1px solid ${cfg.border}`, background:"rgba(16,14,36,0.9)" }}>
      <div style={{ height:3, background:`linear-gradient(90deg,${cfg.color}80,${cfg.color}20)` }} />

      <div className="flex items-center gap-3 px-4 py-3.5 cursor-pointer" onClick={() => setOpen(!open)}>
        <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
          style={{ background:`${cfg.color}18`, color:cfg.color,
            border:`1.5px solid ${cfg.border}`, boxShadow:`0 0 12px ${cfg.glow}` }}>
          {idx + 1}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-slate-200 font-semibold text-sm mb-0.5 truncate">{m.title}</p>
          <div className="flex items-center gap-3">
            <span className="font-bold text-xs" style={{ color:"#818cf8" }}>₹{m.amount?.toLocaleString()}</span>
            {daysLeft !== null && (
              <span className="text-xs flex items-center gap-1"
                style={{ color: daysLeft < 0 ? "#f87171" : daysLeft <= 3 ? "#fbbf24" : "rgba(148,163,184,.5)" }}>
                <Calendar size={10} />
                {daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d left`}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full shrink-0 text-xs font-bold"
          style={{ background:`${cfg.color}15`, border:`1px solid ${cfg.border}`, color:cfg.color }}>
          <Icon size={10} />{cfg.label}
        </div>
        <div style={{ color:"rgba(100,116,139,.5)" }}>
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height:0, opacity:0 }} animate={{ height:"auto", opacity:1 }}
            exit={{ height:0, opacity:0 }} transition={{ duration:.2 }}
            style={{ overflow:"hidden" }}>
            <div className="px-4 pb-4 space-y-3"
              style={{ borderTop:"1px solid rgba(99,102,241,.1)" }}>
              {m.description && (
                <p className="text-sm leading-relaxed pt-3" style={{ color:"rgba(148,163,184,.8)" }}>
                  {m.description}
                </p>
              )}
              {m.submissionNote && (
                <div className="rounded-xl p-3"
                  style={{ background:"rgba(168,85,247,.07)", border:"1px solid rgba(168,85,247,.2)" }}>
                  <p className="text-xs font-bold uppercase tracking-widest mb-1.5"
                    style={{ color:"#c084fc" }}>💬 Freelancer Note</p>
                  <p className="text-sm text-slate-200">{m.submissionNote}</p>
                </div>
              )}
              {m.submissionFiles?.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest mb-2"
                    style={{ color:"rgba(148,163,184,.5)" }}>Deliverables</p>
                  <div className="space-y-1.5">
                    {m.submissionFiles.map((f, i) => (
                      <a key={i} href={f} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium"
                        style={{ background:"rgba(30,27,75,.5)", border:"1px solid rgba(99,102,241,.2)",
                          color:"#a5b4fc", textDecoration:"none" }}>
                        <ExternalLink size={11} />{f.length > 55 ? f.slice(0,55)+"…" : f}
                      </a>
                    ))}
                  </div>
                </div>
              )}
              {m.rejectionNote && (
                <div className="rounded-xl p-3"
                  style={{ background:"rgba(239,68,68,.06)", border:"1px solid rgba(239,68,68,.2)" }}>
                  <p className="text-xs font-bold uppercase tracking-widest mb-1.5"
                    style={{ color:"#f87171" }}>⚠️ Revision Requested</p>
                  <p className="text-sm text-slate-200">{m.rejectionNote}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {isFreelancer && m.status === "pending" &&
                  <GBtn onClick={() => onAction("start", m._id)} disabled={actionLoading}>
                    <Zap size={12}/>Start Work
                  </GBtn>}
                {isFreelancer && ["in-progress","rejected"].includes(m.status) &&
                  <GBtn onClick={() => onAction("openSubmit", m._id)} disabled={actionLoading} color="purple">
                    <Send size={12}/>Submit Work
                  </GBtn>}
                {isFreelancer && m.status === "pending" &&
                  <Ghost onClick={() => onAction("openSubmit", m._id)} disabled={actionLoading}>
                    <Send size={12}/>Submit Directly
                  </Ghost>}
                {isFreelancer && m.status === "rejected" &&
                  <GBtn onClick={() => onAction("start", m._id)} disabled={actionLoading}>
                    <RotateCcw size={12}/>Restart
                  </GBtn>}
                {isClient && m.status === "submitted" && <>
                  <GBtn onClick={() => onAction("approve", m._id)} disabled={actionLoading} color="green">
                    <CheckCircle size={12}/>Approve
                  </GBtn>
                  <GBtn onClick={() => onAction("openReject", m._id)} disabled={actionLoading} color="red">
                    <X size={12}/>Request Changes
                  </GBtn>
                </>}
                {isClient && m.status === "pending" && <>
                  <Ghost onClick={() => onAction("openEdit", m._id, m)}>
                    <Edit2 size={12}/>Edit
                  </Ghost>
                  <Ghost onClick={() => onAction("delete", m._id)} danger>
                    <Trash2 size={12}/>Delete
                  </Ghost>
                </>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ═══ MAIN PAGE ════════════════════════════════════════════════════════════════ */
export default function WorkspacePage() {
  const { id }   = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user }                              = useSelector(s => s.user);
  const { project, isLoading, actionLoading } = useSelector(s => s.workspace);

  // FIX 2: removed unauthenticated fetch for contract — was broken (no credentials)
  // and unused (contract state was never passed to child components).
  // project.budget is used consistently everywhere instead.

  const [addOpen,    setAddOpen]    = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [activeMid,  setActiveMid]  = useState(null);
  const emptyF = { title:"", description:"", amount:"", dueDate:"" };
  const [form,    setForm]    = useState(emptyF);
  const [subForm, setSubForm] = useState({ note:"", files:"" });
  const [rejNote, setRejNote] = useState("");
  const [chatBusy,setChatBusy]= useState(false);
  const [tab,     setTab]     = useState("milestones");

  useEffect(() => { dispatch(getWorkspaceAction(id)); }, [dispatch, id]);

  const handleAction = useCallback(async (type, mid, mdata) => {
    if (type === "start")       { const r = await dispatch(startMilestoneAction(id,mid)); r.success ? toast.success("Milestone started! 🚀") : toast.error(r.message||"Failed"); }
    if (type === "approve")     { const r = await dispatch(approveMilestoneAction(id,mid)); if(r.success){ r.allApproved ? toast.success("All approved! 🎉",{autoClose:5000}) : toast.success("Milestone approved ✅"); } else toast.error(r.message||"Failed"); }
    if (type === "delete")      { if(!window.confirm("Delete this milestone?"))return; const r=await dispatch(deleteMilestoneAction(id,mid)); r.success?toast.success("Deleted"):toast.error(r.message||"Failed"); }
    if (type === "openSubmit")  { setActiveMid(mid); setSubForm({note:"",files:""}); setSubmitOpen(true); }
    if (type === "openReject")  { setActiveMid(mid); setRejNote(""); setRejectOpen(true); }
    if (type === "openEdit")    { setActiveMid(mid); setForm({title:mdata.title,description:mdata.description||"",amount:mdata.amount,dueDate:mdata.dueDate?mdata.dueDate.slice(0,10):""}); setEditOpen(true); }
  }, [dispatch, id]);

  if (isLoading || !project) return <SpinLoader />;

  const myId         = user?._id;
  const isClient     = myId === (project.client?._id    || project.client);
  const isFreelancer = myId === (project.selectedFreelancer?._id || project.selectedFreelancer);
  const ms           = project.milestones || [];
  const pct          = progressPct(ms);
  const ps           = PS_CFG[project.status] || PS_CFG["in-progress"];
  const other        = isClient ? project.selectedFreelancer : project.client;
  const done         = project.status === "completed";

  const handleChat     = async () => { const oid=other?._id||other; if(!oid)return; setChatBusy(true); await dispatch(getOrCreateChatAction(oid)); setChatBusy(false); navigate("/chat"); };
  const handleComplete = async () => { if(!window.confirm("Mark complete? Cannot be undone."))return; const r=await dispatch(completeProjectAction(id)); if(r.success){toast.success("Project completed 🎉");setTab("payment");}else toast.error(r.message||"Failed"); };
  const handleReview   = async (p) => { const r=isClient?await dispatch(reviewFreelancerAction(id,p)):await dispatch(reviewClientAction(id,p)); r?.success?toast.success("Review submitted ⭐"):toast.error(r?.message||"Failed"); };
  const handleAdd      = async (e) => { e.preventDefault(); const r=await dispatch(addMilestoneAction(id,form)); if(r.success){toast.success("Milestone added!");setAddOpen(false);setForm(emptyF);}else toast.error(r.message||"Failed"); };
  const handleEdit     = async (e) => { e.preventDefault(); const r=await dispatch(editMilestoneAction(id,activeMid,form)); if(r.success){toast.success("Updated!");setEditOpen(false);}else toast.error(r.message||"Failed"); };
  const handleSubmit   = async ()  => { const fa=subForm.files.split("\n").map(s=>s.trim()).filter(Boolean); const r=await dispatch(submitMilestoneAction(id,activeMid,{note:subForm.note,submissionFiles:fa})); if(r.success){toast.success("Submitted 📤");setSubmitOpen(false);}else toast.error(r.message||"Failed"); };
  const handleReject   = async ()  => { const r=await dispatch(rejectMilestoneAction(id,activeMid,rejNote)); if(r.success){toast.success("Revision requested");setRejectOpen(false);}else toast.error(r.message||"Failed"); };

  const tabs = [
    { key:"milestones", label:"Milestones", icon:Layers },
    { key:"overview",   label:"Overview",   icon:FileText },
    ...(done ? [
      { key:"payment", label:"Payment", icon:CreditCard },
      { key:"review",  label:"Review",  icon:Star },
    ] : []),
  ];

  return (
    <div style={{ fontFamily:"'DM Sans',sans-serif" }}>
      <style>{css}</style>

      <div className="max-w-5xl mx-auto space-y-5">

        <motion.button whileHover={{ scale:1.05 }} onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm font-semibold mb-2"
          style={{ color:"#a5b4fc", background:"none", border:"none", cursor:"pointer" }}>
          <ArrowLeft size={15} /> Back
        </motion.button>

        {/* ── HERO ── */}
        <motion.div
          initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ duration:.55 }}
          className="relative rounded-2xl overflow-hidden"
          style={{ border:"1px solid rgba(99,102,241,0.2)" }}>
          <div className="relative px-6 md:px-8 pt-7 pb-6"
            style={{ background:"linear-gradient(135deg,rgba(99,102,241,.12),rgba(168,85,247,.08)),rgba(13,12,28,.95)" }}>
            <div className="absolute top-0 left-0 right-0 h-px"
              style={{ background:"linear-gradient(90deg,transparent,#6366f1,#a855f7,transparent)" }} />

            <div className="flex flex-wrap gap-2 mb-3">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                style={isClient
                  ? { background:"rgba(251,191,36,.1)", border:"1px solid rgba(251,191,36,.28)", color:"#fbbf24" }
                  : { background:"rgba(99,102,241,.12)", border:"1px solid rgba(99,102,241,.3)", color:"#a5b4fc" }}>
                {isClient ? "👔 Client" : "💻 Freelancer"}
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                style={{ background:ps.bg, border:`1px solid ${ps.border}`, color:ps.color }}>
                <div className="w-1.5 h-1.5 rounded-full"
                  style={{ background:ps.dot, boxShadow:`0 0 6px ${ps.dot}` }} />
                {ps.label}
              </div>
              {done && (() => {
                const pay = PAY_CFG[project.paymentStatus] || PAY_CFG.unpaid;
                return (
                  <div className="px-3 py-1 rounded-full text-xs font-semibold"
                    style={{ background:pay.color==="#4ade80"?"rgba(34,197,94,.1)":"rgba(249,115,22,.1)",
                      color:pay.color, border:`1px solid ${pay.color}40` }}>
                    {pay.icon} {pay.label}
                  </div>
                );
              })()}
            </div>

            <h1 className="text-2xl md:text-3xl font-bold mb-1 leading-tight"
              style={{ fontFamily:"'Syne',sans-serif",
                background:"linear-gradient(135deg,#818cf8,#c084fc)",
                WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
              {project.title}
            </h1>
            <p className="text-xs mb-4" style={{ color:"rgba(148,163,184,.5)" }}>Project Workspace</p>

            {ms.length > 0 && (
              <div className="mb-5">
                <div className="flex justify-between mb-1.5">
                  <span className="text-xs" style={{ color:"rgba(148,163,184,.6)" }}>
                    {ms.filter(m => m.status === "approved").length}/{ms.length} approved
                  </span>
                  <span className="text-xs font-bold" style={{ color:"#818cf8" }}>{pct}%</span>
                </div>
                <div className="rounded-full overflow-hidden" style={{ height:6, background:"rgba(99,102,241,.12)" }}>
                  <div className="pfill h-full rounded-full"
                    style={{ width:`${pct}%`, background:"linear-gradient(90deg,#6366f1,#a855f7)" }} />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-xs" style={{ color:"rgba(148,163,184,.4)" }}>₹{earnedSoFar(ms).toLocaleString()} approved</span>
                  <span className="text-xs" style={{ color:"rgba(148,163,184,.4)" }}>₹{totalMs(ms).toLocaleString()} total</span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:.97 }}
                onClick={handleChat} disabled={chatBusy}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all"
                style={{ background: chatBusy ? "rgba(99,102,241,.1)" : "rgba(99,102,241,.15)",
                  border:"1px solid rgba(99,102,241,.35)", color:"#a5b4fc", opacity: chatBusy ? .65 : 1 }}>
                <MessageSquare size={14} />
                {chatBusy ? "Opening…" : `Chat with ${isClient ? "Freelancer" : "Client"}`}
              </motion.button>
              {isClient && project.status === "in-progress" && (
                <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:.97 }}
                  onClick={handleComplete} disabled={actionLoading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold"
                  style={{ background:"linear-gradient(135deg,#22c55e,#16a34a)", boxShadow:"0 0 20px rgba(34,197,94,.35)" }}>
                  <Flag size={14} />Mark Complete
                </motion.button>
              )}
            </div>
          </div>
        </motion.div>

        {/* ── STATS GRID ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon:DollarSign,  label:"Budget",     value:`₹${project.budget?.toLocaleString()}` },
            { icon:Layers,      label:"Milestones", value:ms.length },
            { icon:CheckCircle, label:"Approved",   value:ms.filter(m => m.status==="approved").length },
            { icon:Calendar,    label:"Deadline",   value:fmtDate(project.deadline) },
          ].map(({ icon:Icon, label, value }) => (
            <motion.div key={label}
              initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }}
              className="rounded-xl p-4 flex items-start gap-3"
              style={{ background:"rgba(30,27,75,.45)", border:"1px solid rgba(99,102,241,.18)" }}>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ background:"rgba(99,102,241,.15)" }}>
                <Icon size={15} style={{ color:"#818cf8" }} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest"
                  style={{ color:"rgba(148,163,184,.5)" }}>{label}</p>
                <p className="text-slate-100 font-bold text-sm mt-0.5">{value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* ── TABS ── */}
        <div className="flex gap-1.5 p-1 rounded-xl w-fit"
          style={{ background:"rgba(13,12,28,.8)", border:"1px solid rgba(99,102,241,.13)" }}>
          {tabs.map(({ key, label, icon:TI }) => (
            <button key={key} onClick={() => setTab(key)}
              // FIX 4: tab-off class now defined in CSS
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg border text-xs font-semibold transition-all ${tab===key ? "tab-on" : "tab-off"}`}
              style={{ border:"1px solid transparent", cursor:"pointer", background:"none" }}>
              <TI size={13} />{label}
            </button>
          ))}
        </div>

        {/* ── MAIN + SIDEBAR ── */}
        <div className="grid md:grid-cols-3 gap-5">

          <div className="md:col-span-2 space-y-5">

            {tab === "milestones" && (
              <div className="rounded-2xl p-5"
                style={{ background:"rgba(13,12,28,.9)", border:"1px solid rgba(99,102,241,.18)" }}>
                <div className="flex items-center justify-between mb-4">
                  <SectionHeader icon={Layers} title="Milestones" />
                  {isClient && !done && (
                    <GBtn onClick={() => { setForm(emptyF); setAddOpen(true); }} size="xs">
                      <Plus size={13} />Add
                    </GBtn>
                  )}
                </div>
                {ms.length === 0 ? (
                  <div className="text-center py-10 rounded-xl"
                    style={{ border:"1px dashed rgba(99,102,241,.2)", background:"rgba(13,12,28,.5)" }}>
                    <Layers size={32} style={{ color:"rgba(99,102,241,.3)", margin:"0 auto 10px" }} />
                    <p className="font-semibold text-sm" style={{ color:"rgba(148,163,184,.6)" }}>No milestones yet</p>
                    {isClient && <p className="text-xs mt-1" style={{ color:"rgba(148,163,184,.4)" }}>Break the project into trackable milestones</p>}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {ms.map((m, i) => (
                      <MilestoneCard key={m._id} m={m} idx={i}
                        isClient={isClient} isFreelancer={isFreelancer}
                        actionLoading={actionLoading} onAction={handleAction} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "overview" && (
              <div className="rounded-2xl p-5"
                style={{ background:"rgba(13,12,28,.9)", border:"1px solid rgba(99,102,241,.18)" }}>
                <SectionHeader icon={FileText} title="Project Brief" />
                <p className="text-slate-400 text-sm leading-relaxed whitespace-pre-line">
                  {project.description}
                </p>
              </div>
            )}

            {tab === "payment" && done && (
              <div className="rounded-2xl p-5"
                style={{ background:"rgba(13,12,28,.9)", border:"1px solid rgba(99,102,241,.18)" }}>
                <SectionHeader icon={CreditCard} title="Payment" />
                {isClient
                  ? <PaymentPanel project={project} projectId={id} dispatch={dispatch} />
                  : (
                    <div className="text-center py-5 rounded-xl"
                      style={{ background:"rgba(99,102,241,.06)", border:"1px solid rgba(99,102,241,.18)" }}>
                      <TrendingUp size={32} style={{ color:"#818cf8", margin:"0 auto 10px" }} />
                      <p className="text-slate-200 font-bold mb-1">Your Payment</p>
                      <p className="font-bold" style={{ fontSize:"1.8rem",
                        color:(PAY_CFG[project.paymentStatus]||PAY_CFG.unpaid).color }}>
                        {(PAY_CFG[project.paymentStatus]||PAY_CFG.unpaid).icon} ₹{(project?.contract?.agreedAmount || project?.budget || 0).toLocaleString()}
                      </p>
                      <p className="text-xs mt-1" style={{ color:"rgba(148,163,184,.5)" }}>
                        {(PAY_CFG[project.paymentStatus]||PAY_CFG.unpaid).label}
                      </p>
                    </div>
                  )
                }
              </div>
            )}

            {tab === "review" && done && (
              <div className="rounded-2xl p-5"
                style={{ background:"rgba(13,12,28,.9)", border:"1px solid rgba(99,102,241,.18)" }}>
                <SectionHeader icon={Star} title="Reviews" />
                <ReviewPanel project={project} isClient={isClient}
                  isFreelancer={isFreelancer} onSubmitReview={handleReview} />
                {project.clientReview && project.isReviewedByClient && isFreelancer && (
                  <div className="mt-4 rounded-xl p-4"
                    style={{ background:"rgba(99,102,241,.06)", border:"1px solid rgba(99,102,241,.18)" }}>
                    <p className="text-xs font-bold uppercase tracking-widest mb-2"
                      style={{ color:"rgba(148,163,184,.5)" }}>Client's Review of You</p>
                    <div className="flex gap-1 mb-2">
                      {[1,2,3,4,5].map(n => (
                        <Star key={n} size={14}
                          fill={n <= project.clientReview.rating ? "#fbbf24" : "none"}
                          stroke={n <= project.clientReview.rating ? "#fbbf24" : "rgba(148,163,184,.3)"} />
                      ))}
                    </div>
                    {project.clientReview.comment &&
                      <p className="text-xs leading-relaxed" style={{ color:"rgba(148,163,184,.7)" }}>
                        {project.clientReview.comment}
                      </p>}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── SIDEBAR ── */}
          <div className="space-y-4">

            <div className="rounded-2xl p-5"
              style={{ background:"rgba(13,12,28,.9)", border:"1px solid rgba(99,102,241,.18)" }}>
              <p className="text-xs font-bold uppercase tracking-widest mb-3"
                style={{ color:"rgba(148,163,184,.5)" }}>
                {isClient ? "Assigned Freelancer" : "Client"}
              </p>
              {other ? (
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full overflow-hidden shrink-0"
                    style={{ border:"2px solid rgba(99,102,241,.3)" }}>
                    <img src={other.avatar || "/photo.jpg"} alt=""
                      className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-slate-200 font-bold text-sm">{other.name}</p>
                    <p className="text-xs truncate" style={{ color:"rgba(148,163,184,.5)" }}>{other.email}</p>
                    {other.rating > 0 && (
                      <div className="flex items-center gap-1 mt-1">
                        <Star size={11} fill="#fbbf24" stroke="#fbbf24" />
                        <span className="font-bold text-xs" style={{ color:"#fbbf24" }}>{other.rating}</span>
                      </div>
                    )}
                    {isClient && other.skills?.slice(0,3).map((s, i) => (
                      <span key={i} className="skill-pill inline-block mr-1 mt-1">{s}</span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm" style={{ color:"rgba(148,163,184,.5)" }}>Not assigned yet</p>
              )}
            </div>

            <div className="rounded-2xl p-5"
              style={{ background:"rgba(13,12,28,.9)", border:"1px solid rgba(99,102,241,.18)" }}>
              <div className="flex items-center gap-2 mb-3">
                <Calendar size={13} style={{ color:"#818cf8" }} />
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">Timeline</h3>
              </div>
              <div className="space-y-2.5">
                {[["Posted",project.createdAt],["Started",project.startedAt],
                  ["Deadline",project.deadline],["Completed",project.completedAt]].map(([l,v]) => (
                  <div key={l} className="flex justify-between items-center">
                    <span className="text-xs" style={{ color:"rgba(148,163,184,.5)" }}>{l}</span>
                    <span className="text-xs font-semibold text-slate-300">{fmtDate(v)}</span>
                  </div>
                ))}
              </div>
            </div>

            {project.skillsRequired?.length > 0 && (
              <div className="rounded-2xl p-5"
                style={{ background:"rgba(13,12,28,.9)", border:"1px solid rgba(99,102,241,.18)" }}>
                <p className="text-xs font-bold uppercase tracking-widest mb-3"
                  style={{ color:"rgba(148,163,184,.5)" }}>Skills</p>
                <div className="flex flex-wrap gap-2">
                  {project.skillsRequired.map((s,i) => (
                    <span key={i} className="skill-pill">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {ms.length > 0 && (
              <div className="rounded-2xl p-5"
                style={{ background:"rgba(13,12,28,.9)", border:"1px solid rgba(99,102,241,.18)" }}>
                <p className="text-xs font-bold uppercase tracking-widest mb-3"
                  style={{ color:"rgba(148,163,184,.5)" }}>Status Breakdown</p>
                <div className="space-y-2">
                  {Object.entries(MS_CFG).map(([key, cfg]) => {
                    const count = ms.filter(m => m.status === key).length;
                    if (!count) return null;
                    const I = cfg.icon;
                    return (
                      <div key={key} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <I size={12} style={{ color:cfg.color }} />
                          <span className="text-xs" style={{ color:"rgba(148,163,184,.65)" }}>{cfg.label}</span>
                        </div>
                        <span className="font-bold text-xs" style={{ color:cfg.color }}>{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── MODALS ── */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Milestone" icon={Plus}>
        <form onSubmit={handleAdd} className="space-y-4">
          <Fld label="Title" value={form.title}
            onChange={e => setForm({...form,title:e.target.value})}
            placeholder="e.g. Design Mockups" required />
          <Fld label="Description" value={form.description}
            onChange={e => setForm({...form,description:e.target.value})}
            placeholder="What will be delivered…" rows={3} />
          <div className="grid grid-cols-2 gap-4">
            <Fld label="Amount (₹)" type="number" min="1" value={form.amount}
              onChange={e => setForm({...form,amount:e.target.value})}
              placeholder="5000" required />
            <Fld label="Due Date" type="date" value={form.dueDate}
              onChange={e => setForm({...form,dueDate:e.target.value})} />
          </div>
          <GBtn type="submit" size="md" full disabled={actionLoading}>
            <Plus size={14} />{actionLoading ? "Adding…" : "Add Milestone"}
          </GBtn>
        </form>
      </Modal>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Milestone" icon={Edit2}>
        <form onSubmit={handleEdit} className="space-y-4">
          <Fld label="Title" value={form.title}
            onChange={e => setForm({...form,title:e.target.value})}
            placeholder="Title" required />
          <Fld label="Description" value={form.description}
            onChange={e => setForm({...form,description:e.target.value})}
            placeholder="Description…" rows={3} />
          <div className="grid grid-cols-2 gap-4">
            <Fld label="Amount (₹)" type="number" min="1" value={form.amount}
              onChange={e => setForm({...form,amount:e.target.value})} required />
            <Fld label="Due Date" type="date" value={form.dueDate}
              onChange={e => setForm({...form,dueDate:e.target.value})} />
          </div>
          <GBtn type="submit" size="md" full disabled={actionLoading}>
            <Edit2 size={14} />{actionLoading ? "Saving…" : "Save Changes"}
          </GBtn>
        </form>
      </Modal>

      <Modal open={submitOpen} onClose={() => setSubmitOpen(false)} title="Submit Milestone Work" icon={Send}>
        <div className="space-y-4">
          <Fld label="Note to Client" value={subForm.note}
            onChange={e => setSubForm({...subForm,note:e.target.value})}
            placeholder="Describe what you've completed…" rows={4} />
          <Fld label="Deliverable URLs (one per line)" value={subForm.files}
            onChange={e => setSubForm({...subForm,files:e.target.value})}
            placeholder={"https://github.com/you/repo\nhttps://figma.com/link"} rows={3} />
          <div className="flex gap-2">
            <GBtn onClick={handleSubmit} disabled={actionLoading} color="purple" size="md" full>
              <Send size={14} />{actionLoading ? "Submitting…" : "Submit for Review"}
            </GBtn>
            <Ghost onClick={() => setSubmitOpen(false)}>Cancel</Ghost>
          </div>
        </div>
      </Modal>

      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="Request Changes" icon={AlertCircle}>
        <div className="space-y-4">
          <div className="rounded-xl px-4 py-3"
            style={{ background:"rgba(239,68,68,.06)", border:"1px solid rgba(239,68,68,.2)" }}>
            <p className="text-xs" style={{ color:"rgba(148,163,184,.7)" }}>
              The freelancer will see your feedback and can resubmit.
            </p>
          </div>
          <Fld label="Feedback" value={rejNote}
            onChange={e => setRejNote(e.target.value)}
            placeholder="What needs to change?" rows={4} />
          <div className="flex gap-2">
            <GBtn onClick={handleReject} disabled={actionLoading} color="red" size="md" full>
              <AlertCircle size={14} />{actionLoading ? "Sending…" : "Request Changes"}
            </GBtn>
            <Ghost onClick={() => setRejectOpen(false)}>Cancel</Ghost>
          </div>
        </div>
      </Modal>
    </div>
  );
}