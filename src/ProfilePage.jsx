import { useState, useEffect, useRef } from "react";
import {
  User,
  Mail,
  Lock,
  Save,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Shield,
  LogOut,
  Camera,
  Image as ImageIcon
} from "lucide-react";
import { updateProfile, updatePassword, updateEmail } from "firebase/auth";
import { uploadImage } from "./services/imgbb";
import { saveBannerUrl, getBannerUrl } from "./services/userProfile";
import "./ProfilePage.css";

function ProfilePage({ user, onLogout, onProfileUpdate }) {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const [bannerURL, setBannerURL] = useState("");

  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [avatarError, setAvatarError] = useState("");
  const [avatarSuccess, setAvatarSuccess] = useState("");
  const [bannerError, setBannerError] = useState("");
  const [bannerSuccess, setBannerSuccess] = useState("");

  const avatarInputRef = useRef(null);
  const bannerInputRef = useRef(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || "");
      setEmail(user.email || "");
    }
  }, [user]);

  // Load existing banner
  useEffect(() => {
    if (!user) return;
    let active = true;
    getBannerUrl()
      .then((url) => {
        if (active) setBannerURL(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  async function handleAvatarUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setAvatarError("");
    setAvatarSuccess("");
    setUploadingAvatar(true);

    try {
      const url = await uploadImage(file);
      await updateProfile(user, { photoURL: url });
      setAvatarSuccess("Profile picture updated.");
      if (onProfileUpdate) onProfileUpdate();
    } catch (err) {
      setAvatarError(err.message || "Unable to upload image.");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }

  async function handleBannerUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setBannerError("");
    setBannerSuccess("");
    setUploadingBanner(true);

    try {
      const url = await uploadImage(file);
      await saveBannerUrl(url);
      setBannerURL(url);
      setBannerSuccess("Background updated.");
    } catch (err) {
      setBannerError(err.message || "Unable to upload background.");
    } finally {
      setUploadingBanner(false);
      if (bannerInputRef.current) bannerInputRef.current.value = "";
    }
  }

  // ... keep handleProfileUpdate and handlePasswordChange the same as before ...

  async function handleProfileUpdate(event) {
    event.preventDefault();
    setProfileError("");
    setProfileSuccess("");

    if (!displayName.trim()) {
      setProfileError("Display name cannot be empty.");
      return;
    }

    setSavingProfile(true);

    try {
      await updateProfile(user, { displayName: displayName.trim() });

      if (email.trim() !== user.email && email.trim()) {
        await updateEmail(user, email.trim());
      }

      setProfileSuccess("Profile updated successfully.");
      if (onProfileUpdate) onProfileUpdate();
    } catch (err) {
      const messages = {
        "auth/email-already-in-use": "This email is already in use.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/requires-recent-login":
          "Please log out and log back in to change your email.",
        "auth/operation-not-allowed": "Email change is not allowed."
      };
      setProfileError(
        messages[err.code] || err.message || "Unable to update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword) {
      setPasswordError("Please enter your current password.");
      return;
    }
    if (!newPassword) {
      setPasswordError("Please enter a new password.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError("New password must be different from the current one.");
      return;
    }

    setSavingPassword(true);

    try {
      await updatePassword(user, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess("Password changed successfully.");
    } catch (err) {
      const messages = {
        "auth/weak-password":
          "Password is too weak. Use at least 6 characters.",
        "auth/requires-recent-login":
          "Please log out and log back in to change your password.",
        "auth/wrong-password": "Your current password is incorrect.",
        "auth/invalid-credential": "Your current password is incorrect."
      };
      setPasswordError(
        messages[err.code] || err.message || "Unable to change password."
      );
    } finally {
      setSavingPassword(false);
    }
  }

  const initials = (user?.displayName || user?.email || "U")[0].toUpperCase();

  return (
    <section className="profile-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">ACCOUNT</span>
          <h1>Profile settings</h1>
          <p>Manage your personal information and security.</p>
        </div>
      </div>

      {/* Banner + Avatar Profile Card */}
      <div className="profile-card profile-hero-card">
        <div
          className="profile-banner"
          style={
            bannerURL
              ? { backgroundImage: `url(${bannerURL})` }
              : undefined
          }
        >
          <input
            ref={bannerInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleBannerUpload}
          />

          <button
            type="button"
            className="profile-banner-edit"
            onClick={() => bannerInputRef.current?.click()}
            disabled={uploadingBanner}
            title="Change background"
          >
            <ImageIcon size={16} />
            {uploadingBanner ? "Uploading..." : "Change cover"}
          </button>
        </div>

        <div className="profile-hero-body">
          <div className="profile-avatar-wrapper profile-avatar-overlap">
            {user?.photoURL ? (
              <img
                className="profile-avatar-large profile-avatar-img"
                src={user.photoURL}
                alt="Profile"
              />
            ) : (
              <div className="profile-avatar-large">{initials}</div>
            )}

            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleAvatarUpload}
            />

            <button
              type="button"
              className="profile-avatar-edit"
              title="Change profile picture"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadingAvatar}
            >
              <Camera size={16} />
            </button>
          </div>

          <div className="profile-hero-info">
            <h2>{user?.displayName || "Student"}</h2>
            <p>{user?.email}</p>
            <span className="profile-member-badge">
              <Shield size={13} />
              LexiLearn Member
            </span>
          </div>
        </div>

        {(uploadingAvatar || avatarError || avatarSuccess || bannerError || bannerSuccess) && (
          <div className="profile-hero-messages">
            {uploadingAvatar && (
              <p className="profile-avatar-status">Uploading image...</p>
            )}
            {avatarError && (
              <div className="profile-error">
                <AlertCircle size={18} />
                {avatarError}
                <button type="button" onClick={() => setAvatarError("")}>×</button>
              </div>
            )}
            {avatarSuccess && (
              <div className="profile-success">
                <CheckCircle2 size={18} />
                {avatarSuccess}
                <button type="button" onClick={() => setAvatarSuccess("")}>×</button>
              </div>
            )}
            {bannerError && (
              <div className="profile-error">
                <AlertCircle size={18} />
                {bannerError}
                <button type="button" onClick={() => setBannerError("")}>×</button>
              </div>
            )}
            {bannerSuccess && (
              <div className="profile-success">
                <CheckCircle2 size={18} />
                {bannerSuccess}
                <button type="button" onClick={() => setBannerSuccess("")}>×</button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Profile Information */}
      <form className="profile-card" onSubmit={handleProfileUpdate}>
        <div className="profile-card-heading">
          <User size={20} />
          <div>
            <h2>Personal information</h2>
            <p>Update your display name and email address.</p>
          </div>
        </div>

        <div className="profile-fields">
          <div className="form-field">
            <label htmlFor="profile-name">Display name</label>
            <div className="input-wrapper">
              <User size={18} />
              <input
                id="profile-name"
                type="text"
                placeholder="Your display name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoComplete="name"
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="profile-email">Email address</label>
            <div className="input-wrapper">
              <Mail size={18} />
              <input
                id="profile-email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
          </div>
        </div>

        {profileError && (
          <div className="profile-error">
            <AlertCircle size={18} />
            {profileError}
            <button type="button" onClick={() => setProfileError("")}>×</button>
          </div>
        )}
        {profileSuccess && (
          <div className="profile-success">
            <CheckCircle2 size={18} />
            {profileSuccess}
            <button type="button" onClick={() => setProfileSuccess("")}>×</button>
          </div>
        )}

        <div className="profile-actions">
          <button type="submit" className="primary-button" disabled={savingProfile}>
            <Save size={17} />
            {savingProfile ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>

      {/* Password Section */}
      <form className="profile-card" onSubmit={handlePasswordChange}>
        <div className="profile-card-heading">
          <Lock size={20} />
          <div>
            <h2>Change password</h2>
            <p>Update your account password for better security.</p>
          </div>
        </div>

        <div className="profile-fields">
          <div className="form-field">
            <label htmlFor="current-password">Current password</label>
            <div className="input-wrapper">
              <Lock size={18} />
              <input
                id="current-password"
                type={showCurrent ? "text" : "password"}
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowCurrent((v) => !v)}
              >
                {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="new-password">New password</label>
            <div className="input-wrapper">
              <Lock size={18} />
              <input
                id="new-password"
                type={showNew ? "text" : "password"}
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowNew((v) => !v)}
              >
                {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="confirm-password">Confirm new password</label>
            <div className="input-wrapper">
              <Lock size={18} />
              <input
                id="confirm-password"
                type={showConfirm ? "text" : "password"}
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirm((v) => !v)}
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
        </div>

        {passwordError && (
          <div className="profile-error">
            <AlertCircle size={18} />
            {passwordError}
            <button type="button" onClick={() => setPasswordError("")}>×</button>
          </div>
        )}
        {passwordSuccess && (
          <div className="profile-success">
            <CheckCircle2 size={18} />
            {passwordSuccess}
            <button type="button" onClick={() => setPasswordSuccess("")}>×</button>
          </div>
        )}

        <div className="profile-actions">
          <button type="submit" className="primary-button" disabled={savingPassword}>
            <Lock size={17} />
            {savingPassword ? "Changing..." : "Change password"}
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <div className="profile-card profile-danger-card">
        <div className="profile-card-heading">
          <LogOut size={20} />
          <div>
            <h2>Account actions</h2>
            <p>Sign out of your LexiLearn account.</p>
          </div>
        </div>

        <div className="profile-actions">
          <button
            type="button"
            className="profile-logout-button"
            onClick={onLogout}
          >
            <LogOut size={17} />
            Log out
          </button>
        </div>
      </div>
    </section>
  );
}

export default ProfilePage;