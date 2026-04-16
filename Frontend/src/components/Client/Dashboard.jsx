import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  TrendingUp, Briefcase, CheckCircle, DollarSign,
  FileText, Activity, ArrowRight, Zap, Users
} from "lucide-react";
import SpinLoader from "../layout/SpinLoader";
import { getClientStatsAction } from "../../actions/workspaceAction";

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&family=Syne:wght@700;800&display=swap');
  .grad{font-family:'Syne',sans-serif;background:linear-gradient(135deg,#818cf8,#c084fc);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
  .dash-card{background:rgba(13,12,28,0.92);border:1px solid rgba(99,102,241,0.16);border-radius:20px;position:relative;overflow:hidden;}
  .stat-row{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:12px;background:rgba(30,27,75,0.45);border:1px solid rgba(99,102,241,0.1);margin-bottom:8px;}
  .quick-link{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:rgba(30,27,75,0.4);border:1px solid rgba(99,102,241,0.14);cursor:pointer;transition:all .2s;margin-bottom:8px;}
  .quick-link:hover{background:rgba(99,102,241,0.12);border-color:rgba(99,102,241,0.3);transform:translateX(3px);}
  .stat-value{font-family:'DM Sans',sans-serif;font-weight:800;color:#e2e8f0;margin-bottom:2px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
`;

const StatCard = ({ icon: Icon, label, value, sub, color = "#818cf8", delay = 0 }) => {
  const strVal = String(value);
  // shrink font for longer strings like ₹62,000
  const fontSize = strVal.length > 8 ? "1.15rem" : strVal.length > 5 ? "1.35rem" : "1.65rem";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: .45, delay }}
      className="dash-card"
      style={{ padding: 20 }}
    >
      {/* glow blob */}
      <div style={{
        position: "absolute", top: 0, right: 0, width: 80, height: 80,
        borderRadius: "50%", background: `radial-gradient(circle,${color}20 0%,transparent 70%)`,
        transform: "translate(30%,-30%)"
      }} />

      {/* icon */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 12,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: `${color}18`, border: `1px solid ${color}28`
        }}>
          <Icon size={18} style={{ color }} />
        </div>
      </div>

      {/* value — DM Sans, dynamic size */}
      <p className="stat-value" style={{ fontSize }}>{value}</p>

      {/* label */}
      <p style={{
        fontSize: ".7rem", fontWeight: 700, textTransform: "uppercase",
        letterSpacing: ".08em", color: "rgba(148,163,184,.5)", marginTop: 4
      }}>{label}</p>

      {/* sub */}
      {sub && <p style={{ fontSize: ".7rem", color: "rgba(148,163,184,.32)", marginTop: 2 }}>{sub}</p>}

      {/* bottom accent line */}
      <div style={{
        position: "absolute", bottom: 0, left: 0, right: 0, height: 2,
        background: `linear-gradient(90deg,transparent,${color}55,transparent)`
      }} />
    </motion.div>
  );
};

export default function ClientDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.user);
  const { clientStats: stats, statsLoading } = useSelector(s => s.workspace);

  useEffect(() => {
    dispatch(getClientStatsAction());
  }, [dispatch]);

  if (statsLoading && !stats) return <SpinLoader />;

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif" }}>
      <style>{css}</style>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45 }}
        style={{ marginBottom: 28 }}
      >
        <p style={{ color: "rgba(148,163,184,.5)", fontSize: ".84rem", marginBottom: 4 }}>Welcome back 👋</p>
        <h1 className="grad" style={{ fontSize: "1.9rem", fontWeight: 800 }}>{user?.name || "Client"}</h1>
        <p style={{ color: "rgba(148,163,184,.4)", fontSize: ".82rem", marginTop: 4 }}>Here's your project overview</p>
      </motion.div>

      {/* Stats grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
        <StatCard icon={DollarSign}   label="Total Spent"        value={`₹${(stats?.totalSpent || 0).toLocaleString()}`}   color="#818cf8" delay={0} />
        <StatCard icon={Briefcase}    label="Active Projects"    value={stats?.activeProjects || 0}    sub="in progress"   color="#a855f7" delay={.08} />
        <StatCard icon={CheckCircle}  label="Completed"          value={stats?.completedProjects || 0} sub="projects done" color="#14b8a6" delay={.16} />
        <StatCard icon={FileText}     label="Proposals Received" value={stats?.totalProposals || 0}    sub="total"         color="#f59e0b" delay={.24} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>

        {/* Spending overview */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45, delay: .3 }}
          className="dash-card" style={{ padding: 20 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <TrendingUp size={14} style={{ color: "#818cf8" }} />
            <h3 style={{ color: "rgba(148,163,184,.8)", fontSize: ".78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em" }}>
              Spending Overview
            </h3>
          </div>

          {[
            { label: "This Month",       value: stats?.thisMonthSpent,  color: "#818cf8" },
            { label: "Last Month",       value: stats?.lastMonthSpent,  color: "#a855f7" },
            { label: "Pending Payments", value: stats?.pendingPayments, color: "#f59e0b" },
          ].map(item => (
            <div key={item.label} className="stat-row">
              <span style={{ color: "rgba(148,163,184,.7)", fontSize: ".82rem" }}>{item.label}</span>
              <span style={{
                fontFamily: "'DM Sans',sans-serif",
                color: "#e2e8f0", fontWeight: 700, fontSize: ".9rem"
              }}>
                ₹{(item.value || 0).toLocaleString()}
              </span>
            </div>
          ))}
        </motion.div>

        {/* Quick actions */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45, delay: .36 }}
          className="dash-card" style={{ padding: 20 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <Activity size={14} style={{ color: "#818cf8" }} />
            <h3 style={{ color: "rgba(148,163,184,.8)", fontSize: ".78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em" }}>
              Quick Actions
            </h3>
          </div>

          <div className="quick-link" onClick={() => navigate("/create-project")}>
            <Zap size={13} style={{ color: "#818cf8" }} />
            <span style={{ color: "#a5b4fc", fontSize: ".84rem", fontWeight: 500 }}>Post Project</span>
            <ArrowRight size={14} style={{ marginLeft: "auto", color: "rgba(148,163,184,.4)" }} />
          </div>

          <div className="quick-link" onClick={() => navigate("/projects")}>
            <Briefcase size={13} style={{ color: "#a855f7" }} />
            <span style={{ color: "#a5b4fc", fontSize: ".84rem", fontWeight: 500 }}>Manage Projects</span>
            <ArrowRight size={14} style={{ marginLeft: "auto", color: "rgba(148,163,184,.4)" }} />
          </div>

          <div className="quick-link" onClick={() => navigate("/proposals/all")}>
            <Users size={13} style={{ color: "#14b8a6" }} />
            <span style={{ color: "#a5b4fc", fontSize: ".84rem", fontWeight: 500 }}>View Proposals</span>
            <ArrowRight size={14} style={{ marginLeft: "auto", color: "rgba(148,163,184,.4)" }} />
          </div>
        </motion.div>

      </div>
    </div>
  );
}