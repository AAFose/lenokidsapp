import { Link } from 'react-router-dom';
import { ArrowLeft, Check, CreditCard, Calendar, AlertCircle } from 'lucide-react';
import '../styles/Subscription.css';

export function Subscription() {
  return (
    <div className="subscription-page">
      {/* Header */}
      <div className="header">
        <div className="header-inner">
          <Link to="/parent-dashboard" className="back-btn">
            <ArrowLeft />
          </Link>
          <div className="header-text">
            <div className="subtitle">Settings</div>
            <div className="title">Subscription & Access</div>
          </div>
        </div>
      </div>

      <div className="content-wrapper">
        <div className="wireframe-tag">WIREFRAME: Subscription Management</div>

        <div className="grid-layout">
          {/* Main Content */}
          <div className="main-content">
            {/* Current Plan */}
            <section className="card current-plan">
              <h2>Current Plan</h2>
              <div className="plan-box">
                <div className="plan-header">
                  <div>
                    <h3>Free Plan</h3>
                    <div className="plan-status">Active</div>
                  </div>
                  <div className="plan-price">$0</div>
                </div>
                <div className="plan-features">
                  <div className="feature"><Check /> 5 activities per month</div>
                  <div className="feature"><Check /> Basic progress tracking</div>
                  <div className="feature"><Check /> WhatsApp + Web access</div>
                </div>
                <div className="plan-warning">
                  <AlertCircle />
                  <div>
                    <div>You've used 3 of 5 activities this month</div>
                    <div className="reset-info">Resets on December 1, 2025</div>
                  </div>
                </div>
              </div>
            </section>

            {/* Upgrade Options */}
            <section className="card upgrade-options">
              <h2>Upgrade to Premium</h2>

              <div className="premium-plan">
                <div className="tag">RECOMMENDED</div>
                <div className="plan-header">
                  <div>
                    <h3>Premium Plan</h3>
                    <div className="plan-status">Unlock full features</div>
                  </div>
                  <div>
                    <div className="plan-price">$9.99</div>
                    <div className="plan-period">/month</div>
                  </div>
                </div>

                <div className="plan-features">
                  <div className="feature"><Check /> <strong>Unlimited</strong> activities</div>
                  <div className="feature"><Check /> Full performance reports & analytics</div>
                  <div className="feature"><Check /> Download & schedule reports</div>
                  <div className="feature"><Check /> AI handwriting feedback</div>
                  <div className="feature"><Check /> Priority customer support</div>
                  <div className="feature"><Check /> Ad-free experience</div>
                </div>

                <button className="upgrade-btn">Upgrade to Premium</button>
                <div className="note">Cancel anytime • First 7 days free</div>
              </div>

              {/* Annual Option */}
              <div className="annual-plan">
                <div className="tag save">SAVE 20%</div>
                <div className="plan-header">
                  <div>
                    <h3>Premium Annual</h3>
                    <div className="plan-status">Pay yearly and save</div>
                  </div>
                  <div>
                    <div className="plan-price">$95.88</div>
                    <div className="plan-period">/year</div>
                  </div>
                </div>
                <div className="text-sm">That's only <strong>$7.99/month</strong> — save $24/year!</div>
                <button className="annual-btn">Choose Annual Plan</button>
              </div>
            </section>

            {/* Payment Method */}
            <section className="card payment-method">
              <h2><CreditCard /> Payment Method</h2>
              <div className="payment-info">No payment method on file</div>
              <button className="add-payment-btn">Add Payment Method</button>
            </section>

            {/* Billing History */}
            <section className="card billing-history">
              <h2><Calendar /> Billing History</h2>
              <div className="billing-info">No billing history available</div>
            </section>
          </div>

          {/* Sidebar */}
          <div className="sidebar">
            {/* Plan Comparison */}
            <section className="card plan-comparison">
              <h3>Plan Comparison</h3>
              <div className="comparison-content">
                <div>
                  <div className="plan-name">Free Plan</div>
                  <ul>
                    <li>• 5 activities/month</li>
                    <li>• Basic tracking</li>
                    <li>• Both platforms</li>
                  </ul>
                </div>
                <div className="premium-comparison">
                  <div className="plan-name">Premium Plan</div>
                  <ul>
                    <li>• Unlimited activities</li>
                    <li>• Full reports</li>
                    <li>• Advanced analytics</li>
                    <li>• AI feedback</li>
                    <li>• Priority support</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Usage This Month */}
            <section className="card usage">
              <h3>Usage This Month</h3>
              <div className="usage-bar">
                <div className="usage-info">
                  <span>Activities</span>
                  <span>3 / 5</span>
                </div>
                <div className="usage-track">
                  <div className="usage-fill" style={{ width: '60%' }}></div>
                </div>
              </div>
              <div className="reset-count">Resets in 9 days</div>
            </section>

            {/* Help */}
            <section className="card help">
              <h3>Need Help?</h3>
              <p>Have questions about plans or billing? We're here to help.</p>
              <button className="contact-btn">Contact Support</button>
            </section>

            {/* FAQ */}
            <section className="card faq">
              <h3>Quick FAQs</h3>
              <div className="faq-list">
                <div>
                  <div>Can I cancel anytime?</div>
                  <p>Yes, cancel with no penalties.</p>
                </div>
                <div>
                  <div>Do you offer refunds?</div>
                  <p>30-day money-back guarantee.</p>
                </div>
                <div>
                  <div>Multiple children?</div>
                  <p>Add more profiles for $4.99/child.</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
