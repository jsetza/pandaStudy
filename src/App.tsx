import { Ambience } from './components/Ambience'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { DemoVideo } from './components/DemoVideo'
import { Features } from './components/Features'
import { HowItWorks } from './components/HowItWorks'
import { Why } from './components/Why'
import { Install } from './components/Install'
import { InstallIpad } from './components/InstallIpad'
import { Faq } from './components/Faq'
import { Footer } from './components/Footer'

export default function App() {
  return (
    <div className="relative min-h-screen">
      <Ambience />
      <Nav />
      <main className="relative z-10">
        <Hero />
        <DemoVideo src={`${import.meta.env.BASE_URL}demo.mp4`} poster={`${import.meta.env.BASE_URL}demo-poster.jpg`} />
        <Features />
        <HowItWorks />
        <Why />
        <Install />
        <InstallIpad />
        <Faq />
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  )
}