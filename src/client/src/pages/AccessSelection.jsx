//=================================={ Import Section }==========================================================
import React, { Component } from "react";
import { MessageCircle, Monitor, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "../styles/AccessSelection.css";

/*==================================={ Navigate Wrapper }===============================================*/

export function withNavigation(ComponentClass) { // Helper to inject `navigate` into class component
  return function(props) {
    const navigate = useNavigate();
    return <ComponentClass {...props} navigate={navigate} />;
  };
}

/*==================================={ AccessSelection Class }=============================================*/
class AccessSelection extends Component {
 
  handleLaunchWebApp = () => {  // Handler for Web App launch
    const { navigate } = this.props;
    navigate("/child-dashboard"); // Points to ChildDashboard route
  };

  
  handleAccessParent = () => { // Handler for Parent/Teacher access
    const { navigate } = this.props;
    navigate("/parent-dashboard");
  };

  render() {
    return (
      <div className="access-page-wrapper">  {/* NAVBAR */}
        <nav className="navbar">
          <div className="nav-left">
            <div className="logo-circle">LK</div>
            <span className="nav-title">LenoKids</span>
          </div>
        </nav>

       
        <div className="content-container">  {/* MAIN HEADER */}
          <h1 className="main-title">How would you like to learn today?</h1>
          <p className="subtitle">Choose your preferred learning method</p>
        </div>

        
        <div className="cards-row"> {/* TWO CARDS ROW */}
          <div className="card"> {/* --- WHATSAPP CARD --- */}
            <div className="icon green-icon">
              <MessageCircle className="text-white" size={32} />
            </div>

            <h2 className="font-semibold text-lg mb-2">WhatsApp Chatbot</h2>
            <p className="text-sm text-gray-500 mb-4 px-4">
              Learn on the go using our WhatsApp bot. No app installation needed.
            </p>

            <button className="btn btn-green">Connect WhatsApp</button>
            <button className="btn-outline">
              Opens WhatsApp with setup instructions
            </button>
          </div>

          <div className="card"> {/* --- WEB APP CARD --- */}
            <div className="icon pink-purple-icon">
              <Monitor className="text-white" size={32} />
            </div>

            <h2 className="font-semibold text-lg mb-2">Web App</h2>
            <p className="text-sm text-gray-500 mb-4 px-4">
              Full learning experience on your browser. Perfect for tablets and
              computers.
            </p>

            <button onClick={this.handleLaunchWebApp} className="btn btn-purple"> {/* PARENT / TEACHER HUB */}
              Launch Web App
            </button>
          </div>
        </div>

        <div className="parent-box"> {/* PARENT / TEACHER HUB */}
          <p className="text-gray-600 text-sm">
            Are you a parent or teacher?
          </p>

          <button onClick={this.handleAccessParent} className="btn btn-purple">
            Access Parent/Teacher Dashboard
          </button>
        </div>

        <div className="footer-note"> {/* FOOTER NOTE */}
          <span className="text-yellow-500 mr-1">⚡</span>
          Note: All your progress is synced across both platforms. Start on
          WhatsApp and continue on the web, or vice versa!
        </div>
      </div>
    );
  }
}

/*==================================={ Export with Navigation }===========================================*/
export default withNavigation(AccessSelection);
