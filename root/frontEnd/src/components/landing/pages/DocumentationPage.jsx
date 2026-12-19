import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, Wrench, BarChart3, Mail } from 'lucide-react';
import styles from '../../../styles/DocumentationPage.module.css';

const DocumentationPage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className={styles.docsContainer}>
      <header className={styles.docsHeader}>
        <div className={styles.headerContent}>
          <Link to="/" className={styles.backButton} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><ArrowLeft size={16} /> Back to Home</Link>
          <h1 className={styles.mainTitle}>System Documentation</h1>
          <p className={styles.subtitle}>Injibara University Staff Transport and Scheduling Management System</p>
        </div>
      </header>

      <main className={styles.docsMain}>
        <section className={styles.docsSection}>
          <h2>Overview</h2>
          <p>
            The Injibara University Staff Transport and Scheduling Management System is a comprehensive platform designed to streamline transportation logistics for university staff and students. It integrates real-time tracking, intelligent scheduling, maintenance management, and comprehensive reporting into a single, cohesive application.
          </p>
          <div className={styles.highlightBox}>
            <strong>Mission:</strong> To provide efficient, reliable, and secure transportation services for the university community through automated fleet management and smart scheduling.
          </div>
        </section>

        <section className={styles.docsSection}>
          <h2>System Architecture</h2>
          <p>
            The platform is built using modern web technologies: a React.js frontend for a dynamic, responsive user interface, and a Node.js/Express backend communicating with a robust MySQL database. The system utilizes Server-Sent Events (SSE) for real-time location updates and JWT for secure, role-based authentication.
          </p>
        </section>

        <section className={styles.docsSection}>
          <h2>User Roles & Responsibilities</h2>
          <div className={styles.roleGrid}>
            
            <div className={styles.roleCard}>
              <div className={styles.roleIcon} style={{ background: 'linear-gradient(135deg, #6366f1, #38bdf8)' }}>TM</div>
              <h3>Transport Manager</h3>
              <ul>
                <li>Oversees all transportation operations.</li>
                <li>Creates and manages trip schedules.</li>
                <li>Assigns drivers and vehicles to trips.</li>
                <li>Reviews transport requests from Department Heads.</li>
                <li>Analyzes system-wide performance reports.</li>
              </ul>
            </div>

            <div className={styles.roleCard}>
              <div className={styles.roleIcon} style={{ background: 'linear-gradient(135deg, #0ea5e9, #38bdf8)' }}>FO</div>
              <h3>Fleet Officer</h3>
              <ul>
                <li>Manages vehicle inventory and status.</li>
                <li>Logs fuel consumption and expenditures.</li>
                <li>Schedules and tracks vehicle maintenance.</li>
                <li>Uploads and manages vehicle documents (insurance, registration).</li>
              </ul>
            </div>

            <div className={styles.roleCard}>
              <div className={styles.roleIcon} style={{ background: 'linear-gradient(135deg, #10b981, #34d399)' }}>DR</div>
              <h3>Driver</h3>
              <ul>
                <li>Views assigned trips and schedules.</li>
                <li>Updates real-time trip status and location.</li>
                <li>Reports on-road incidents or breakdowns.</li>
                <li>Submits post-trip vehicle condition reports.</li>
              </ul>
            </div>

            <div className={styles.roleCard}>
              <div className={styles.roleIcon} style={{ background: 'linear-gradient(135deg, #f59e0b, #fbbf24)' }}>DH</div>
              <h3>Department Head</h3>
              <ul>
                <li>Requests specific trips or transport for departmental use.</li>
                <li>Views scheduled upcoming trips for their department.</li>
                <li>Provides feedback and ratings on completed trips.</li>
              </ul>
            </div>

            <div className={styles.roleCard}>
              <div className={styles.roleIcon} style={{ background: 'linear-gradient(135deg, #8b5cf6, #a78bfa)' }}>ST</div>
              <h3>Student / Staff</h3>
              <ul>
                <li>Views the public or personal transport schedule.</li>
                <li>Tracks the location of the campus buses.</li>
                <li>Submits feedback on transport services.</li>
              </ul>
            </div>

            <div className={styles.roleCard}>
              <div className={styles.roleIcon} style={{ background: 'linear-gradient(135deg, #ef4444, #f87171)' }}>GG</div>
              <h3>Gate Guard</h3>
              <ul>
                <li>Monitors authorized vehicles entering and exiting the campus.</li>
                <li>Verifies scheduled trips against actual vehicle movements.</li>
                <li>Maintains security logs of transport fleet.</li>
              </ul>
            </div>

            <div className={styles.roleCard}>
              <div className={styles.roleIcon} style={{ background: 'linear-gradient(135deg, #ec4899, #f472b6)' }}>UA</div>
              <h3>University Admin</h3>
              <ul>
                <li>Manages user accounts and roles across the entire system.</li>
                <li>Accesses high-level analytics and audit logs.</li>
                <li>Ensures system compliance and overall administrative oversight.</li>
              </ul>
            </div>

          </div>
        </section>

        <section className={styles.docsSection}>
          <h2>Key Features</h2>
          <div className={styles.featureList}>
            <div className={styles.featureItem}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><MapPin size={18} /> Real-Time Tracking</h4>
              <p>Live GPS updates allow all stakeholders to see the exact location of vehicles in transit, reducing wait times and improving safety.</p>
            </div>
            <div className={styles.featureItem}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Calendar size={18} /> Automated Scheduling</h4>
              <p>The system intelligently prevents scheduling conflicts for drivers and vehicles, ensuring maximum fleet utilization.</p>
            </div>
            <div className={styles.featureItem}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Wrench size={18} /> Maintenance Management</h4>
              <p>Proactive maintenance tracking ensures vehicles are serviced on time, extending their lifespan and preventing unexpected breakdowns.</p>
            </div>
            <div className={styles.featureItem}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><BarChart3 size={18} /> Advanced Analytics</h4>
              <p>Comprehensive reports provide insights into fuel efficiency, driver performance, and overall operational costs.</p>
            </div>
            <div className={styles.featureItem}>
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Mail size={18} /> Integrated Communication</h4>
              <p>A built-in messaging and feedback system allows seamless communication between department heads, transport managers, and the public.</p>
            </div>
          </div>
        </section>

      </main>

      <footer className={styles.docsFooter}>
        <p>&copy; {new Date().getFullYear()} Injibara University. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default DocumentationPage;
