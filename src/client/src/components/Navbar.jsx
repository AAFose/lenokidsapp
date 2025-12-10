//=========================== Import Section ==========================================================
import React, { Component } from "react";
import { Link } from "react-router-dom";
import { Menu, User, Star } from "lucide-react";
import "../styles/Navbar.css";
import "../styles/LandingPage.css";

/*==================================NAVBAR CLASS===========================================================*/
export class Navbar extends Component {
  constructor(props) {
    super(props);
    this.state = { menuOpen: false };
  }

  toggleMenu = () => {
    this.setState({ menuOpen: !this.state.menuOpen });
  };

  render() {
    const { variant = "landing", userData } = this.props;
    const { menuOpen } = this.state;

    return (
      <nav className={`navbar-wrapper ${variant === "landing" ? "landing-navbar" : ""}`}>
        <div className="nav-container">
          {/* Logo - Far Left */}
          <Link to="/" className="nav-logo">
            <div className="logo-icon">LK</div>
            <span className="logo-text">LenoKids</span>
          </Link>

          {/* Desktop Links - Far Right */}
          {variant === "landing" ? (
            <>
              <div className="nav-links desktop-only">
                <a href="#how-it-works">How It Works</a>
                <a href="#features">Features</a>
                <a href="#pricing">Pricing</a>

                <Link to="/log" className="nav-button-secondary">Login</Link>
                <Link to="/register" className="nav-button-primary">Sign Up</Link>
              </div>

              {/* Mobile Menu Button */}
              <button className="mobile-nav-button md:hidden" onClick={this.toggleMenu}>
                <Menu />
              </button>
            </>
          ) : (
            <div className="nav-links">
              <div className="user-info">
                <Star />
                <span>{userData?.stars || 0}</span>
              </div>
              <Link to="/" className="nav-links">
                <User />
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu */}
        {menuOpen && variant === "landing" && (
          <div className="mobile-menu">
            <a href="#how-it-works">How It Works</a>
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <Link to="/log" className="nav-button-secondary">Login</Link>
            <Link to="/register" className="nav-button-primary">Sign Up</Link>
          </div>
        )}
      </nav>
    );
  }
}
