
//=========================== Import Sectiond==========================================================
import React, { Component } from "react";
import { Link } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { MessageCircle, Monitor,Star,Target,TrendingUp,Users,BookOpen, Sparkles, } from "lucide-react";
import "../styles/LandingPage.css";

/*====================================================================================================
STATIC DATA ARRAYS {TODO: Replace with dynamic data from backend in the future}
==================================================================================================*/
const steps = [
  {
    step: "01",
    title: "Sign Up & Choose",
    description:
      "Create an account. Choose to learn via web app or WhatsApp chatbot.",
    icon: Users,
    color: "purple",
  },
  {
    step: "02",
    title: "Start Learning",
    description:
      "Access lessons, games, storytelling, and exercises tailored to your level.",
    icon: BookOpen,
    color: "pink",
  },
  {
    step: "03",
    title: "Track Progress",
    description:
      "System tracks results, adapts difficulty, and parents see detailed reports.",
    icon: TrendingUp,
    color: "blue",
  },
];

const features = [
  {
    icon: TrendingUp,
    title: "Personalized Learning",
    description:
      "AI adapts content difficulty based on performance and progress.",
    color: "purple",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp + Web",
    description:
      "Access via web browser or WhatsApp chatbot—same backend, same progress.",
    color: "green",
  },
  {
    icon: Target,
    title: "Multi-Skill Focus",
    description:
      "Reading, writing, spelling, speaking, understanding, and more.",
    color: "pink",
  },
  {
    icon: Star,
    title: "Gamification",
    description:
      "Earn stars, badges, and unlock new levels as you learn.",
    color: "yellow",
  },
  {
    icon: Users,
    title: "Parent Dashboard",
    description:
      "Parents and teachers see detailed performance reports and insights.",
    color: "blue",
  },
  {
    icon: Monitor,
    title: "Cross-Platform",
    description:
      "Seamless experience across mobile, tablet, and desktop devices.",
    color: "indigo",
  },
];

const testimonials = [
  {
    quote:
      "My daughter loves the storytelling section. She learns without even realizing it!",
    author: "Sarah M.",
    role: "Parent",
    avatar: "SM",
  },
  {
    quote:
      "The WhatsApp bot is brilliant. My son can learn on the go, no app needed.",
    author: "John D.",
    role: "Parent",
    avatar: "JD",
  },
  {
    quote:
      "As a teacher, the admin dashboard helps me track all my students in one place.",
    author: "Mrs. Johnson",
    role: "Educator",
    avatar: "MJ",
  },
];


/*==================================MAIN LANDING PAGE CLASS=========================================================== */
export class LandingPage extends Component {
  render() {
    return (
      <div className="landing-page">
        <Navbar variant="landing" />
        <HeroSection />
        <StepsSection />
        <FeaturesSection />
        <TestimonialsSection />
        <PricingSection />
        <Footer />
      </div>
    );
  }
}


/*================================HERO SECTION=============================================================== */
class HeroSection extends Component {
  render() {
    return (
      <section className="hero-section">
        <div className="hero-overlay"></div>
        <div className="hero-container">
          <div className="hero-grid">
            <div className="hero-text animate-fade-in">  {/* LEFT SIDE TEXT */}
              <div className="hero-badge">
                <Sparkles className="icon" />
                <span>AI-Powered Learning Platform</span>
              </div>
              <h1>Personalized Learning for Children</h1>
              <p>
                LenoKids adapts to your child's pace. Learn through storytelling,
                handwriting, spelling, and more—on the web or via WhatsApp chatbot.
              </p>
              <div className="hero-buttons">
                <Link to="/access" className="btn-primary">
                  Start Learning Free
                </Link>
                <Link to="/access" className="btn-secondary">
                  <MessageCircle className="icon" />
                  Try WhatsApp Bot
                </Link>
              </div>
              <p className="hero-note">✨ Free forever • No credit card required</p>{/* TODO: Make text dynamic */}
            </div>

            <div className="hero-image">  {/* RIGHT SIDE PREVIEW CARD */}
              <div className="hero-image-bg"></div>
              <div className="hero-card">
                <BookOpen className="book-icon" /> 
                <h3>248 Stars Earned</h3> 
                <p>Join thousands of happy learners</p>
                <div className="stars-row">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="star-icon" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }
}


/*=============================================SECTION WRAPPER==================================================== */
class Section extends Component {
  render() {
    const { title, subtitle, id, children } = this.props;
    return (
      <section id={id} className="section">
        <div className="section-container">
          <header className="section-header">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </header>

          {children}
        </div>
      </section>
    );
  }
}

/*========================================STEPS SECTION======================================================= */
class StepsSection extends Component {
  render() {
    return (
      <Section
        id="how-it-works"
        title="How It Works"
        subtitle="Get started in three simple steps"
      >
        <div className="grid-3">
          {steps.map((s) => (
            <StepCard key={s.step} {...s} />
          ))}
        </div>
      </Section>
    );
  }
}
/*========================================STEPS CARD======================================================= */
class StepCard extends Component {
  render() {
    const { step, title, description, icon: Icon, color } = this.props;
    return (
      <div className="step-card">
        <div className={`step-icon ${color}`}>
          <Icon />
        </div>
        <div className="step-number">STEP {step}</div> {/* TODO: Step numbers dynamic from backend */}

        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    );
  }
}

/*==========================================FEATURES SECTION================================================== */
class FeaturesSection extends Component {
  render() {
    return (
      <Section
        id="features"
        title="Powerful Features"
        subtitle="Everything your child needs to succeed"
      >
        <div className="features-grid">
          {features.map((f, i) => (
            <FeatureCard key={i} feature={f} />
          ))}
        </div>
      </Section>
    );
  }
}

/*=============================================FEATURE CARD============================================ */
class FeatureCard extends Component {
  render() {
    const { feature } = this.props;
    const Icon = feature.icon;

    return (
      <div className="feature-card">
        <div className={`feature-icon ${feature.color}`}>
          <Icon />
        </div>

        <h3>{feature.title}</h3>
        <p>{feature.description}</p>
      </div>
    );
  }
}

/* ================================TESTIMONIALS SECTION==========================================*/
  
class TestimonialsSection extends Component {
  render() {
    return (
      <Section
        id="testimonials"
        title="What Parents Say"
        subtitle="Trusted by thousands of families"
      >
        <div className="features-grid">
          {testimonials.map((t, i) => (
            <TestimonialCard key={i} testimonial={t} />
          ))}
        </div>
      </Section>
    );
  }
}
/* =======================================TESTIMONIALS CARD================================================*/
class TestimonialCard extends Component {
  render() {
    const { testimonial } = this.props;

    return (
      <div className="feature-card">
        {/* TODO: Fetch rating dynamically */}
        <div className="stars-row">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="star-icon" />
          ))}
        </div>

        <p>"{testimonial.quote}"</p>

        <div className="flex items-center mt-4">
          <div className="hero-badge">{testimonial.avatar}</div>
          <div className="ml-2">
            <div className="font-medium">{testimonial.author}</div>
            <div className="text-sm text-gray-600">{testimonial.role}</div>
          </div>
        </div>
      </div>
    );
  }
}

/* ======================================PRICING SECTION=================================================*/
class PricingSection extends Component {
  render() {
    return (
      <Section
        id="pricing"
        title="Simple Pricing"
        subtitle="Start free, upgrade when you're ready"
      >
        <div className="pricing-grid">
          <PricingCard type="free" />
          <PricingCard type="premium" />
        </div>
      </Section>
    );
  }
}
/* ======================================PRICING ACTION=================================================*/
class PricingCard extends Component {
  render() {
    const { type } = this.props;
    const isFree = type === "free";

    return (
      <div className={`pricing-card ${isFree ? "free" : "premium"}`}>
        {!isFree && <div className="popular-badge">POPULAR</div>}

        <h3>{isFree ? "Free" : "Premium"}</h3>

        <div className="price">
          {isFree ? "$0" : "$9.99"}
          <span>/month</span>
        </div>

        <ul>
          {isFree ? (
            <>
              <li>5 activities per month</li>
              <li>Basic progress tracking</li>
              <li>Web + WhatsApp access</li>
            </>
          ) : (
            <>
              <li>Unlimited activities</li>
              <li>Full performance reports</li>
              <li>Advanced analytics</li>
              <li>Priority support</li>
              <li>Ad-free experience</li>
            </>
          )}
        </ul>

        <Link to={isFree ? "/access" : "/subscription"} className="btn-primary">
          {isFree ? "Get Started" : "Start Premium"}
        </Link>
      </div>
    );
  }
}

/*===============================FOOTER================================================*/

class Footer extends Component {
  render() {
    return (
      <footer className="footer">
        <div className="footer-container">
          <div className="footer-grid">
            <div>
              <div className="logo">
                <span>LK</span>LenoKids
              </div>
              <p>Personalized learning for children aged 5–13.</p>
            </div>

            <div>
              <h4>Product</h4>
              <ul>
                <li>
                  <a href="#features">Features</a>
                </li>
                <li>
                  <a href="#pricing">Pricing</a>
                </li>
                <li>
                  <a href="#how-it-works">How It Works</a>
                </li>
              </ul>
            </div>

            <div>
              <h4>Company</h4>
              <ul>
                <li>
                  <a href="#about">About</a>
                </li>
                <li>
                  <a href="#contact">Contact</a>
                </li>
                <li>
                  <a href="#privacy">Privacy</a>
                </li>
              </ul>
            </div>

            <div>
              <h4>Connect</h4>
              <ul>
                <li>
                  <a href="#whatsapp">WhatsApp</a>
                </li>
                <li>
                  <a href="#support">Support</a>
                </li>
                <li>
                  <a href="#faq">FAQ</a>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            © 2025 LenoKids. All rights reserved.
          </div>
        </div>
      </footer>
    );
  }
}

/*========================================== END OF LANDINGPAGE===========================================*/
