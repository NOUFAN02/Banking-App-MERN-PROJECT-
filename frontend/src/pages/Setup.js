import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Cropper from 'react-easy-crop';
import API from '../lib/api';
import '../styles/Setup.css';

const Setup = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);

  // Crop states
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [imageSrc, setImageSrc] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = JSON.parse(localStorage.getItem('user') || 'null');

    if (!token) {
      navigate('/login');
      return;
    }

    if (userData?.profileComplete) {
      navigate('/dashboard');
    }
  }, [navigate]);

  const indianStates = {
    'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad'],
    'Delhi': ['New Delhi', 'South Delhi', 'North Delhi', 'East Delhi', 'West Delhi'],
    'Karnataka': ['Bengaluru', 'Mysore', 'Hubli', 'Mangalore', 'Belgaum'],
    'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Tiruchirappalli'],
    'Telangana': ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam'],
    'West Bengal': ['Kolkata', 'Howrah', 'Durgapur', 'Siliguri', 'Asansol'],
    'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar'],
    'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Agra', 'Varanasi', 'Prayagraj'],
    'Rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer'],
    'Punjab': ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala'],
    'Kerala': ['Kochi', 'Thiruvananthapuram', 'Muvattupuzha', 'Kozhikode', 'Kollam', 'Thrissur'],
    'Bihar': ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga'],
    'Madhya Pradesh': ['Bhopal', 'Indore', 'Gwalior', 'Jabalpur', 'Ujjain'],
    'Haryana': ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Hisar']
  };

  useEffect(() => {
    setStates(Object.keys(indianStates));
  }, []);

  const handleStateChange = (state) => {
    setFormData(prev => ({ ...prev, state, city: '' }));
    setCities(indianStates[state] || []);
  };

  const [formData, setFormData] = useState({
    profilePicture: null,
    profilePicturePreview: null,
    fullName: '',
    dateOfBirth: '',
    gender: '',
    phoneNumber: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    branchCode: '',
    accountNumber: '',
    transactionPin: '',
    confirmPin: '',
    securityQuestion: '',
    securityAnswer: '',
    recoveryEmail: '',
  });

  const [errors, setErrors] = useState({});

  const branchOptions = [
    'AR-MUM-0042', 'AR-DEL-0015', 'AR-BLR-0023',
    'AR-CHE-0031', 'AR-KOL-0008', 'AR-HYD-0056',
    'AR-PUN-0067', 'AR-AHM-0078', 'AR-JAI-0089'
  ];

  const securityQuestions = [
    'What was your first pet\'s name?',
    'What is your mother\'s maiden name?',
    'What city were you born in?',
    'What was your first school name?',
    'What is your favorite movie?'
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Handle Enter key press
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !cropModalOpen) {
      e.preventDefault();
      if (currentStep < 6) {
        if (validateStep()) {
          setCurrentStep(prev => prev + 1);
          setError('');
        }
      } else if (currentStep === 6) {
        handleSubmit();
      }
    }
  };

  const onFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImageSrc(reader.result);
        setCropModalOpen(true);
      });
      reader.readAsDataURL(file);
    }
  };

  const onCropComplete = (croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const createCroppedImage = async () => {
    try {
      const canvas = document.createElement('canvas');
      const image = new Image();
      image.src = imageSrc;

      await new Promise((resolve) => {
        image.onload = resolve;
      });

      const scaleX = image.naturalWidth / image.width;
      const scaleY = image.naturalHeight / image.height;

      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;

      const ctx = canvas.getContext('2d');

      ctx.drawImage(
        image,
        croppedAreaPixels.x * scaleX,
        croppedAreaPixels.y * scaleY,
        croppedAreaPixels.width * scaleX,
        croppedAreaPixels.height * scaleY,
        0,
        0,
        croppedAreaPixels.width,
        croppedAreaPixels.height
      );

      const croppedImage = canvas.toDataURL('image/jpeg', 0.9);

      const res = await fetch(croppedImage);
      const blob = await res.blob();
      const file = new File([blob], 'profile.jpg', { type: 'image/jpeg' });

      setFormData(prev => ({
        ...prev,
        profilePicture: file,
        profilePicturePreview: croppedImage
      }));

      setCropModalOpen(false);
      setImageSrc(null);
    } catch (error) {
      console.error('Error cropping image:', error);
    }
  };

  const validateStep = () => {
    const newErrors = {};

    if (currentStep === 1) {
      if (!formData.fullName.trim()) newErrors.fullName = 'Full name is required';
      if (!formData.dateOfBirth) {
        newErrors.dateOfBirth = 'Date of birth is required';
      } else {
        const birthDate = new Date(formData.dateOfBirth);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
        if (age < 18) {
          newErrors.dateOfBirth = 'You must be at least 18 years old';
        }
      }
      if (!formData.gender) newErrors.gender = 'Gender is required';
    }
    else if (currentStep === 2) {
      if (!formData.phoneNumber) {
        newErrors.phoneNumber = 'Phone number is required';
      } else if (!/^[6-9][0-9]{9}$/.test(formData.phoneNumber)) {
        newErrors.phoneNumber = 'Phone number must be 10 digits and start with 6-9';
      }
      if (!formData.address.trim()) newErrors.address = 'Address is required';
      if (!formData.city) newErrors.city = 'City is required';
      if (!formData.state) newErrors.state = 'State is required';
      if (!formData.pincode) {
        newErrors.pincode = 'Pincode is required';
      } else if (!/^\d{6}$/.test(formData.pincode)) {
        newErrors.pincode = 'Pincode must be 6 digits';
      }
    }
    else if (currentStep === 3) {
      if (!formData.branchCode) newErrors.branchCode = 'Branch code is required';
      if (!formData.accountNumber) {
        newErrors.accountNumber = 'Account number is required';
      } else if (!/^[1-9][0-9]{11}$/.test(formData.accountNumber)) {
        newErrors.accountNumber = 'Account number must be 12 digits and not start with 0';
      }
    }
    else if (currentStep === 4) {
      if (!formData.transactionPin) {
        newErrors.transactionPin = 'Transaction PIN is required';
      } else if (!/^\d{4}$/.test(formData.transactionPin)) {
        newErrors.transactionPin = 'PIN must be 4 digits';
      }
      if (formData.transactionPin !== formData.confirmPin) {
        newErrors.confirmPin = 'PINs do not match';
      }
    }
    else if (currentStep === 5) {
      if (!formData.securityQuestion) newErrors.securityQuestion = 'Security question is required';
      if (!formData.securityAnswer.trim()) newErrors.securityAnswer = 'Security answer is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep()) {
      setCurrentStep(prev => prev + 1);
      setError('');
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => prev - 1);
    setError('');
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');

      const submitData = {
        fullName: formData.fullName,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        phoneNumber: formData.phoneNumber,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        branchCode: formData.branchCode,
        accountNumber: formData.accountNumber,
        transactionPin: formData.transactionPin,
        securityQuestion: formData.securityQuestion,
        securityAnswer: formData.securityAnswer,
        recoveryEmail: formData.recoveryEmail,
        profilePicture: formData.profilePicturePreview
      };
      console.log('setup submitData:', submitData);

      const response = await API.post('/auth/setup', submitData);

      const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
      const updatedUser = response.data.user || {};
      const mergedUser = {
        ...currentUser,
        ...updatedUser,
        profileComplete: true
      };

      localStorage.setItem('user', JSON.stringify(mergedUser));
      navigate('/dashboard');
    } catch (err) {
      console.error('Setup error:', err);
      const errorMsg = err.response?.data?.message || 'Setup failed. Please try again.';
      setError(errorMsg);

      // Automatically navigate to the correct step based on error
      if (errorMsg.toLowerCase().includes('phone') || errorMsg.toLowerCase().includes('mobile') || errorMsg.toLowerCase().includes('contact')) {
        setCurrentStep(2);
      }
      else if (errorMsg.toLowerCase().includes('account') || errorMsg.toLowerCase().includes('branch')) {
        setCurrentStep(3);
      }
      else if (errorMsg.toLowerCase().includes('pin')) {
        setCurrentStep(4);
      }
      else if (errorMsg.toLowerCase().includes('security') || errorMsg.toLowerCase().includes('recovery') || errorMsg.toLowerCase().includes('question')) {
        setCurrentStep(5);
      }
      else if (errorMsg.toLowerCase().includes('profile') || errorMsg.toLowerCase().includes('name') || errorMsg.toLowerCase().includes('dob')) {
        setCurrentStep(1);
      }
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="step-content">
            <h3>Personal Profile</h3>
            <p>Tell us about yourself</p>

            <div className="profile-picture-section">
              <div
                className="profile-preview"
                onClick={() => fileInputRef.current.click()}
              >
                {formData.profilePicturePreview ? (
                  <img src={formData.profilePicturePreview} alt="Profile" className="profile-image" />
                ) : (
                  <div className="upload-placeholder">
                    <span className="upload-icon">📸</span>
                    <span>Upload Photo</span>
                  </div>
                )}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={onFileSelect}
                accept="image/jpeg,image/png,image/jpg"
                style={{ display: 'none' }}
              />
            </div>

            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="Enter your full name"
              />
              {errors.fullName && <span className="field-error">{errors.fullName}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Date of Birth</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleInputChange}
                  onKeyPress={handleKeyPress}
                  max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]}
                />
                {errors.dateOfBirth && <span className="field-error">{errors.dateOfBirth}</span>}
              </div>

              <div className="form-group">
                <label>Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  onKeyPress={handleKeyPress}
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
                {errors.gender && <span className="field-error">{errors.gender}</span>}
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="step-content">
            <h3>Contact Details</h3>
            <p>How can we reach you?</p>

            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="10-digit mobile number"
                maxLength="10"
              />
              {errors.phoneNumber && <span className="field-error">{errors.phoneNumber}</span>}
            </div>

            <div className="form-group">
              <label>Address</label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="Street address"
                rows="2"
              />
              {errors.address && <span className="field-error">{errors.address}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>State</label>
                <select
                  name="state"
                  value={formData.state}
                  onChange={(e) => handleStateChange(e.target.value)}
                  onKeyPress={handleKeyPress}
                >
                  <option value="">Select State</option>
                  {states.map(state => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
                {errors.state && <span className="field-error">{errors.state}</span>}
              </div>

              <div className="form-group">
                <label>City</label>
                <select
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  onKeyPress={handleKeyPress}
                  disabled={!formData.state}
                >
                  <option value="">Select City</option>
                  {cities.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
                {errors.city && <span className="field-error">{errors.city}</span>}
              </div>
            </div>

            <div className="form-group">
              <label>Pincode</label>
              <input
                type="text"
                name="pincode"
                value={formData.pincode}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="6-digit pincode"
                maxLength="6"
              />
              {errors.pincode && <span className="field-error">{errors.pincode}</span>}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="step-content">
            <h3>Bank Account Details</h3>
            <p>Link your bank account</p>

            <div className="form-group">
              <label>Branch Code</label>
              <select
                name="branchCode"
                value={formData.branchCode}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
              >
                <option value="">Select branch</option>
                {branchOptions.map(branch => (
                  <option key={branch} value={branch}>{branch}</option>
                ))}
              </select>
              {errors.branchCode && <span className="field-error">{errors.branchCode}</span>}
            </div>

            <div className="form-group">
              <label>Account Number</label>
              <input
                type="text"
                name="accountNumber"
                value={formData.accountNumber}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="12-digit account number"
                maxLength="12"
              />
              {errors.accountNumber && <span className="field-error">{errors.accountNumber}</span>}
            </div>
          </div>
        );

      case 4:
        return (
          <div className="step-content">
            <h3>Security PIN</h3>
            <p>Create a 4-digit transaction PIN</p>

            <div className="form-group">
              <label>Transaction PIN</label>
              <input
                type="password"
                name="transactionPin"
                value={formData.transactionPin}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="4-digit PIN"
                maxLength="4"
                pattern="\d{4}"
              />
              {errors.transactionPin && <span className="field-error">{errors.transactionPin}</span>}
            </div>

            <div className="form-group">
              <label>Confirm PIN</label>
              <input
                type="password"
                name="confirmPin"
                value={formData.confirmPin}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="Confirm PIN"
                maxLength="4"
                pattern="\d{4}"
              />
              {errors.confirmPin && <span className="field-error">{errors.confirmPin}</span>}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="step-content">
            <h3>Recovery Options</h3>
            <p>Set up account recovery</p>

            <div className="form-group">
              <label>Security Question</label>
              <select
                name="securityQuestion"
                value={formData.securityQuestion}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
              >
                <option value="">Select a question</option>
                {securityQuestions.map((q, idx) => (
                  <option key={idx} value={q}>{q}</option>
                ))}
              </select>
              {errors.securityQuestion && <span className="field-error">{errors.securityQuestion}</span>}
            </div>

            <div className="form-group">
              <label>Security Answer</label>
              <input
                type="text"
                name="securityAnswer"
                value={formData.securityAnswer}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="Your answer"
              />
              {errors.securityAnswer && <span className="field-error">{errors.securityAnswer}</span>}
            </div>

            <div className="form-group">
              <label>Recovery Email (Optional)</label>
              <input
                type="email"
                name="recoveryEmail"
                value={formData.recoveryEmail}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                placeholder="Backup email address"
              />
            </div>
          </div>
        );

      case 6:
        return (
          <div className="step-content">
            <h3>Review Your Information</h3>
            <p>Please verify everything is correct</p>

            <div className="summary-section">
              <div className="summary-group">
                <div className="summary-row">
                  <span className="summary-label">Full Name:</span>
                  <span className="summary-value">{formData.fullName || 'Not provided'}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Date of Birth:</span>
                  <span className="summary-value">{formData.dateOfBirth || 'Not provided'}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Gender:</span>
                  <span className="summary-value">{formData.gender || 'Not provided'}</span>
                </div>
              </div>

              <div className="summary-group">
                <div className="summary-row">
                  <span className="summary-label">Phone Number:</span>
                  <span className="summary-value">{formData.phoneNumber || 'Not provided'}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Address:</span>
                  <span className="summary-value">{formData.address}, {formData.city}, {formData.state} - {formData.pincode}</span>
                </div>
              </div>

              <div className="summary-group">
                <div className="summary-row">
                  <span className="summary-label">Branch Code:</span>
                  <span className="summary-value">{formData.branchCode || 'Not selected'}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Account Number:</span>
                  <span className="summary-value">XXXX{formData.accountNumber?.slice(-4) || 'Not provided'}</span>
                </div>
              </div>

              <div className="summary-group">
                <div className="summary-row">
                  <span className="summary-label">Transaction PIN:</span>
                  <span className="summary-value">•••• (Set)</span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Security Question:</span>
                  <span className="summary-value">{formData.securityQuestion?.substring(0, 40) || 'Not set'}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Recovery Email:</span>
                  <span className="summary-value">{formData.recoveryEmail || 'Not provided'}</span>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="setup-container">
      <div className="setup-form-wrapper">
        {/* TOP SECTION */}
        <div className="setup-top">
          <div className="setup-heading">
            <h1>Complete your account setup</h1>
            <p>Secure your banking profile in a few simple steps</p>
          </div>

          <div className="progress-steps">
            {[1, 2, 3, 4, 5, 6].map(step => (
              <div
                key={step}
                className={`progress-step 
                ${currentStep === step ? 'active' : ''} 
                ${currentStep > step ? 'completed' : ''}`}
              >
                <div className="step-circle">
                  {currentStep > step ? '✓' : step}
                </div>
                <span className="step-label">
                  {step === 1 && 'Profile'}
                  {step === 2 && 'Contact'}
                  {step === 3 && 'Bank'}
                  {step === 4 && 'PIN'}
                  {step === 5 && 'Recovery'}
                  {step === 6 && 'Review'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div className="setup-content">
          {/* LEFT SIDE - Form */}
          <div className="setup-left">
            {error && <div className="error-message">{error}</div>}

            <form onSubmit={(e) => e.preventDefault()}>
              {renderStepContent()}

              <div className="form-navigation">
                {currentStep > 1 && (
                  <button type="button" className="btn-back" onClick={prevStep}>
                    ← Back
                  </button>
                )}
                {currentStep < 6 ? (
                  <button type="button" className="btn-next" onClick={nextStep}>
                    Continue →
                  </button>
                ) : (
                  <button type="button" className="btn-submit" onClick={handleSubmit} disabled={loading}>
                    {loading ? 'Setting up...' : 'Start Banking →'}
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* RIGHT SIDE - Dark Theme (Matching Signup Page) */}
          <div className="setup-right">
            <div>
              <span className="brand-badge">✦ TRUSTED BY THOUSANDS</span>
              <h2>The smarter way to bank in India.</h2>
              <p>
                Aura Bank combines security, simplicity and speed — giving you complete control
                over your savings, deposits and financial future.
              </p>
            </div>

            <div className="setup-stats">
              <div>
                <h3>₹2.4Cr+</h3>
                <span>Total deposits managed</span>
              </div>
              <div>
                <h3>3.5%</h3>
                <span>Annual interest rate</span>
              </div>
              <div>
                <h3>50K+</h3>
                <span>Active customers</span>
              </div>
              <div>
                <h3>24/7</h3>
                <span>Customer support</span>
              </div>
            </div>

            <div className="setup-quote">
              <p>“Your financial security is not just our promise — it's our purpose.”</p>
              <span>— Aura Bank, est. 2024</span>
            </div>
          </div>
        </div>
      </div>

      {/* CROP MODAL */}
      {cropModalOpen && (
        <div className="crop-modal-overlay">
          <div className="crop-modal">
            <div className="crop-modal-header">
              <h3>Crop Profile Picture</h3>
              <button className="crop-close-btn" onClick={() => setCropModalOpen(false)}>×</button>
            </div>
            <div className="crop-container">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className="crop-modal-footer">
              <button className="crop-cancel-btn" onClick={() => setCropModalOpen(false)}>Cancel</button>
              <button className="crop-save-btn" onClick={createCroppedImage}>Save & Crop</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Setup;