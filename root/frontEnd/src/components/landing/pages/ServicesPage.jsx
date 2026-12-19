import React, { useEffect } from 'react'
import Header from '../header'
import Footer from '../footer'
import ServicesSection from '../servicesSection'
import styles from '../../../styles/LandingPage.module.css'

const ServicesPage = () => {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className={styles.landingPage}>
      <Header />
      <main className={styles.mainContent} style={{ paddingTop: '80px', minHeight: '80vh' }}>
        <section className={styles.section}>
          <ServicesSection />
        </section>
      </main>
      <Footer />
    </div>
  )
}

export default ServicesPage
