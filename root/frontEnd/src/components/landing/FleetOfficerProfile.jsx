import React, { useState, useEffect, useRef } from 'react'
import { Settings, Calendar, CheckCircle2, Route, ChevronUp, ChevronDown, Trophy, Check, Mail, Link2, Briefcase, Smartphone } from 'lucide-react'
import styles from '../../styles/FleetOfficerProfile.module.css'

// Import fleet officer image (replace with your actual image path)
import officerImage from '../../assets/images/officer.jpg'

const FleetOfficerProfile = () => {
  const [showBio, setShowBio] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const sectionRef = useRef(null)

  const toggleBio = () => {
    setShowBio(!showBio)
  }

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          animateStats()
        }
      },
      { threshold: 0.2 }
    )

    if (sectionRef.current) {
      observer.observe(sectionRef.current)
    }

    return () => observer.disconnect()
  }, [])

  const animateStats = () => {
    const stats = [
      { element: document.querySelector(`.${styles.statNumber1}`), target: 10, suffix: '+' },
      { element: document.querySelector(`.${styles.statNumber2}`), target: 24, suffix: '/7' },
      { element: document.querySelector(`.${styles.statNumber3}`), target: 500, suffix: 'K+' }
    ]

    stats.forEach(stat => {
      if (stat.element) {
        let current = 0
        const increment = stat.target / 50
        const timer = setInterval(() => {
          current += increment
          if (current >= stat.target) {
            stat.element.textContent = stat.target + stat.suffix
            clearInterval(timer)
          } else {
            stat.element.textContent = Math.floor(current) + stat.suffix
          }
        }, 20)
      }
    })
  }

  const achievements = [
    'Reduced vehicle downtime by 60%',
    'Implemented digital fuel tracking system',
    'Achieved 100% document compliance',
    'Extended vehicle lifespan by 3+ years'
  ]

  return (
    <section id="fleet-officer" className={styles.profileSection} ref={sectionRef}>
      {/* White Background with Subtle Elements */}
      <div className={styles.profileBackground}>
        <div className={styles.gradientOrb1}></div>
        <div className={styles.gradientOrb2}></div>
      </div>

      <div className={styles.container}>
        <div className={`${styles.profileCard} ${isVisible ? styles.visible : ''}`}>
          {/* Image Section */}
          <div className={styles.imageSection}>
            <div className={styles.imageWrapper}>
              <div className={styles.imageGlow}></div>
              <img 
                src={officerImage} 
                alt="Fleet Officer - Meron Alemu" 
                className={styles.profileImage}
              />
              <div className={styles.imageBorder}></div>
            </div>
            <div className={styles.experienceBadge}>
              <span className={styles.badgeYears}>10+</span>
              <span className={styles.badgeText}>Years of Excellence</span>
            </div>
          </div>

          {/* Content Section */}
          <div className={styles.contentSection}>
            <div className={styles.badge}>
              <span className={styles.badgeIcon} style={{ display: 'inline-flex', alignItems: 'center' }}><Settings size={15} /></span>
              <span>Operations Management</span>
              <div className={styles.badgePulse}></div>
            </div>
            
            <h2 className={styles.sectionTitle}>
              Fleet Officer
            </h2>
            
            <h3 className={styles.officerName}>
              Meron Alemu
              <div className={styles.nameUnderline}></div>
            </h3>
            
            {/* Stats Grid */}
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Calendar size={24} /></div>
                <div className={`${styles.statNumber} ${styles.statNumber1}`}>10+</div>
                <div className={styles.statLabel}>Years Experience</div>
                <div className={styles.statProgress}></div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CheckCircle2 size={24} /></div>
                <div className={`${styles.statNumber} ${styles.statNumber2}`}>24/7</div>
                <div className={styles.statLabel}>Fleet Uptime</div>
                <div className={styles.statProgress}></div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Route size={24} /></div>
                <div className={`${styles.statNumber} ${styles.statNumber3}`}>500K+</div>
                <div className={styles.statLabel}>KM Managed</div>
                <div className={styles.statProgress}></div>
              </div>
            </div>

            {/* Bio Button */}
            <button
              onClick={toggleBio}
              className={styles.bioButton}
            >
              <span>{showBio ? 'Hide Biography' : 'Read Biography'}</span>
              <span className={`${styles.buttonArrow} ${showBio ? styles.arrowRotated : ''}`} style={{ display: 'inline-flex', alignItems: 'center' }}>
                {showBio ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </span>
            </button>

            {/* Biography Section */}
            <div className={`${styles.bioSection} ${showBio ? styles.bioExpanded : ''}`}>
              {showBio && (
                <div className={styles.bioContent}>
                  <div className={styles.bioText}>
                    <p>
                      Meron Alemu is the dedicated Fleet Officer at Injibara University, 
                      responsible for managing the entire vehicle fleet including maintenance, 
                      fuel tracking, and document compliance. With over 10 years of experience 
                      in fleet management, she has implemented preventive maintenance schedules 
                      that reduced breakdowns by 40%.
                    </p>
                    <p>
                      Her expertise in fuel efficiency tracking has saved the university over 
                      200,000 ETB annually. She holds a Bachelor's degree in Automotive Engineering 
                      from Bahir Dar University and is certified in Fleet Management from the 
                      Ethiopian Transport Authority.
                    </p>
                    
                    <div className={styles.achievementsSection}>
                      <h4 className={styles.achievementsTitle}>
                        <span className={styles.trophyIcon} style={{ display: 'inline-flex', alignItems: 'center' }}><Trophy size={18} /></span>
                        Key Achievements
                      </h4>
                      <div className={styles.achievementsGrid}>
                        {achievements.map((achievement, index) => (
                          <div key={index} className={styles.achievementItem}>
                            <span className={styles.checkIcon} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Check size={14} strokeWidth={2.5} /></span>
                            <span>{achievement}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Quote Section */}
                    <div className={styles.quoteSection}>
                      <div className={styles.quoteIcon}>"</div>
                      <p className={styles.quoteText}>
                        Efficient fleet management is the backbone of reliable university transportation.
                      </p>
                      <div className={styles.quoteAuthor}>- Meron Alemu</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Contact Section */}
            <div className={styles.contactSection}>
              <button className={styles.contactButton}>
                <span style={{ display: 'inline-flex', alignItems: 'center' }}><Mail size={16} /></span>
                <span>Contact Officer</span>
              </button>
              <div className={styles.socialLinks}>
                <a href="#" className={styles.socialLink} aria-label="Website"><Link2 size={18} /></a>
                <a href="#" className={styles.socialLink} aria-label="LinkedIn"><Briefcase size={18} /></a>
                <a href="#" className={styles.socialLink} aria-label="Phone"><Smartphone size={18} /></a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default FleetOfficerProfile