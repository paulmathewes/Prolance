import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Briefcase, CheckCircle, DollarSign, User, ExternalLink, Star } from "lucide-react";
import { motion } from "framer-motion";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import SpinLoader from "../layout/SpinLoader";

export default function ClientCompletedProjects() {
  const [completedProjects, setCompletedProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const { data } = await axios.get("http://localhost:3000/api/client/projects/completed", { withCredentials: true });
        setCompletedProjects(data.completedProjects || []);

      } catch (error) {
        console.error("Error fetching completed projects:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  if (loading) return <SpinLoader />;

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Syne:wght@700;800&display=swap');
        .grad-text{font-family:'Syne',sans-serif;background:linear-gradient(135deg,#818cf8,#c084fc);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
      `}</style>

      {/* HEADER */}
      <div className="mb-7">
        <h1 className="grad-text text-3xl font-bold mb-1">Completed Projects</h1>
        <p className="text-slate-500 text-sm">{completedProjects.length} completed projects</p>
      </div>

      {/* EMPTY STATE */}
      {completedProjects.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-20 rounded-2xl"
          style={{ border: "1px dashed rgba(99,102,241,0.25)", background: "rgba(13,12,28,0.6)" }}
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
            style={{ background: "rgba(99,102,241,0.15)" }}
          >
            <Briefcase size={22} style={{ color: "#818cf8" }} />
          </div>
          <p className="font-bold text-sm mb-1" style={{ color: "rgba(148,163,184,0.7)" }}>
            No completed projects
          </p>
          <p className="text-xs" style={{ color: "rgba(148,163,184,0.35)" }}>
            Completed projects will appear here
          </p>
        </div>
      ) : (
        /* PROJECT LIST */
        <div className="space-y-3">
          {completedProjects.map((project, i) => (
            <motion.div
              key={project._id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              onClick={() => navigate(`/projects/${project._id}/workspace`)}
              className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 rounded-2xl cursor-pointer transition-all"
              style={{ background: "rgba(13,12,28,0.9)", border: "1px solid rgba(99,102,241,0.18)" }}
            >
              {/* LEFT */}
              <div className="flex-1 min-w-0">
                <h3
                  className="text-slate-100 font-bold text-base leading-tight mb-1 truncate"
                  style={{ fontFamily: "'Syne',sans-serif" }}
                >
                  {project.title}
                </h3>

                <div className="flex items-center gap-1.5 text-xs" style={{ color: "rgba(148,163,184,0.6)" }}>
                  <User size={11} />
                  {project.selectedFreelancer?.name || "N/A"}
                </div>
              </div>

              {/* STATUS + BUDGET */}
              <div className="flex sm:flex-col items-center sm:items-end gap-3 shrink-0">
                {/* completed badge */}
                <div
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                  style={{
                    background: "rgba(20,184,166,0.12)",
                    border: "1px solid rgba(20,184,166,0.3)",
                    color: "#5eead4"
                  }}
                >
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#14b8a6" }} />
                  Completed
                </div>

                {/* budget */}
                <div className="text-xs font-bold" style={{ color: "#818cf8" }}>
                  ₹{(project?.contract?.agreedAmount || project?.budget || 0).toLocaleString()}
                </div>

                {/* payment status */}
                <div
                  className="text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{
                    background: project.paymentStatus === "paid" ? "rgba(34,197,94,0.1)" : "rgba(251,191,36,0.1)",
                    color: project.paymentStatus === "paid" ? "#4ade80" : "#fbbf24",
                    border: `1px solid ${project.paymentStatus === "paid" ? "rgba(34,197,94,0.25)" : "rgba(251,191,36,0.25)"}`
                  }}
                >
                  {project.paymentStatus === "paid" ? "✅ Paid" : "⏳ Pending"}
                </div>
              </div>

              {/* ACTIONS */}
              <div className="flex gap-2 shrink-0">
                {/* <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    alert("Review feature coming soon ⭐");
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
                  style={{
                    background: "rgba(99,102,241,0.12)",
                    border: "1px solid rgba(99,102,241,0.28)",
                    color: "#a5b4fc"
                  }}
                >
                  <Star size={12} /> Review
                </motion.button> */}

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/projects/${project._id}/workspace`);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold"
                  style={{
                    background: "linear-gradient(135deg,#6366f1,#a855f7)",
                    boxShadow: "0 0 18px rgba(99,102,241,0.35)"
                  }}
                >
                  <ExternalLink size={12} /> View
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}