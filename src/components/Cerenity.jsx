import { motion } from "framer-motion";
import { Link } from "react-router-dom";

import "../styles/cerenity.css";

function Cerenity() {
  return (
    <section className="cerenity">
      {/* BACK */}
      <div className="cerenity-back">
        <Link to="/">
          <span>←</span>
          KEMBALI KE HOME
        </Link>
      </div>

      {/* HERO */}
      <div className="cerenity-content">
        <motion.div
          className="cerenity-text"
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <span className="cerenity-label">HMTI • STUDY CLUB</span>

          <h1>
            CERENITY
            <br />
            <span>STUDY CLUB</span>
          </h1>

          <div className="cerenity-line"></div>

          <p>
            Cerenity adalah study club yang jadi ruang belajar dan berkembang
            bareng buat mahasiswa yang tertarik di bidang teknologi.
          </p>

          <p>
            Dengan suasana yang santai, kolaboratif, dan suportif, Cerenity
            hadir sebagai tempat untuk eksplorasi, diskusi, dan ngembangin skill
            tanpa tekanan.
          </p>
        </motion.div>
      </div>

      {/* BOTTOM */}
      <motion.div
        className="cerenity-bottom"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
      >
        <span>LEARN • BUILD • GROW</span>

        <h2>
          Tumbuh bersama,
          <br />
          <span>melangkah lebih jauh.</span>
        </h2>
      </motion.div>
    </section>
  );
}

export default Cerenity;
