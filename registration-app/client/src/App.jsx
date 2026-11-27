import { useCallback, useEffect, useState } from 'react';

const INITIAL_FORM = {
  full_name: '',
  email: '',
  phone: '',
  date_of_birth: '',
  gender: '',
  course: '',
  address: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS_REGEX = /^[+\d\s()-]{7,20}$/;

const COURSE_SUGGESTIONS = [
  'Computer Science',
  'Data Science & AI',
  'Cloud & DevOps Engineering',
  'Cybersecurity',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Business Administration',
];

function validateForm(values) {
  const errors = {};
  const fullName = values.full_name.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();
  const dob = values.date_of_birth.trim();
  const gender = values.gender.trim();
  const course = values.course.trim();
  const address = values.address.trim();

  if (!fullName) {
    errors.full_name = 'Full name is required.';
  } else if (fullName.length > 100) {
    errors.full_name = 'Full name must be 100 characters or fewer.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (email.length > 150 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address (e.g. name@example.com).';
  }

  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else {
    const digits = phone.replace(/\D/g, '');
    if (
      !PHONE_CHARS_REGEX.test(phone) ||
      digits.length < 7 ||
      digits.length > 15
    ) {
      errors.phone = 'Enter a valid phone number (7 to 15 digits).';
    }
  }

  if (!dob) {
    errors.date_of_birth = 'Date of birth is required.';
  } else {
    const today = new Date().toISOString().split('T')[0];
    if (dob > today) {
      errors.date_of_birth = 'Date of birth cannot be in the future.';
    }
  }

  if (!gender) {
    errors.gender = 'Please select a gender.';
  }

  if (!course) {
    errors.course = 'Course or department is required.';
  } else if (course.length > 100) {
    errors.course = 'Course / Department must be 100 characters or fewer.';
  }

  if (!address) {
    errors.address = 'Address is required.';
  }

  return errors;
}

function formatDate(dateString) {
  if (!dateString) return '—';
  return dateString.slice(0, 10);
}

function formatTimestamp(timestamp) {
  if (!timestamp) return '—';
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) return timestamp;
  return parsed.toLocaleString();
}

export default function App() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [registrations, setRegistrations] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [apiHealth, setApiHealth] = useState('checking');

  const checkHealth = useCallback(async () => {
    try {
      const response = await fetch('/api/health');
      if (!response.ok) {
        setApiHealth('unhealthy');
        return;
      }
      setApiHealth('healthy');
    } catch {
      setApiHealth('unhealthy');
    }
  }, []);

  const fetchRegistrations = useCallback(async () => {
    setIsLoadingList(true);
    setErrorMessage('');
    try {
      const response = await fetch('/api/registrations');
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to load registrations.');
      }
      setRegistrations(Array.isArray(payload.data) ? payload.data : []);
      setApiHealth('healthy');
    } catch (err) {
      setErrorMessage(
        err.message || 'Unable to connect to the registration API.'
      );
      setApiHealth('unhealthy');
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    fetchRegistrations();
  }, [checkHealth, fetchRegistrations]);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function handleCancelEdit() {
    setEditingId(null);
    setFormData(INITIAL_FORM);
    setFieldErrors({});
    setErrorMessage('');
  }

  function handleEditClick(record) {
    setEditingId(record.id);
    setFormData({
      full_name: record.full_name || '',
      email: record.email || '',
      phone: record.phone || '',
      date_of_birth: record.date_of_birth ? record.date_of_birth.slice(0, 10) : '',
      gender: record.gender || '',
      course: record.course || '',
      address: record.address || '',
    });
    setFieldErrors({});
    setSuccessMessage('');
    setErrorMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccessMessage('');
    setErrorMessage('');

    const validationErrors = validateForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setErrorMessage('Please fix the highlighted validation errors.');
      return;
    }

    setIsSubmitting(true);
    const isEditing = editingId !== null;
    const url = isEditing
      ? `/api/registrations/${editingId}`
      : '/api/registrations';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: formData.full_name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          date_of_birth: formData.date_of_birth.trim(),
          gender: formData.gender.trim(),
          course: formData.course.trim(),
          address: formData.address.trim(),
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          payload.error ||
            `Failed to ${isEditing ? 'update' : 'save'} registration.`
        );
      }

      setFormData(INITIAL_FORM);
      setFieldErrors({});
      setEditingId(null);
      setSuccessMessage(
        payload.message ||
          (isEditing
            ? 'Registration updated successfully.'
            : 'Registration saved successfully.')
      );
      await fetchRegistrations();
    } catch (err) {
      setErrorMessage(
        err.message || 'An unexpected error occurred while saving.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(record) {
    const confirmed = window.confirm(
      `Delete registration for "${record.full_name}" (ID #${record.id})?`
    );
    if (!confirmed) return;

    setDeletingId(record.id);
    setSuccessMessage('');
    setErrorMessage('');

    try {
      const response = await fetch(`/api/registrations/${record.id}`, {
        method: 'DELETE',
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to delete registration.');
      }

      if (editingId === record.id) {
        handleCancelEdit();
      }
      setSuccessMessage(
        payload.message || 'Registration deleted successfully.'
      );
      await fetchRegistrations();
    } catch (err) {
      setErrorMessage(err.message || 'Failed to delete registration.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-content">
          <div>
            <p className="eyebrow">Three-Tier Docker Application</p>
            <h1>Student &amp; Participant Registration</h1>
            <p className="subtitle">
              React + Vite served by Nginx, proxied to Express &amp; persisted
              in MySQL 8.
            </p>
          </div>
          <div className={`health-badge health-${apiHealth}`}>
            <span className="health-dot" aria-hidden="true" />
            <span>
              API:{' '}
              {apiHealth === 'healthy'
                ? 'Connected'
                : apiHealth === 'checking'
                  ? 'Checking...'
                  : 'Unavailable'}
            </span>
          </div>
        </div>
      </header>

      <main className="main-container">
        {successMessage && (
          <div className="alert alert-success" role="status">
            <span>{successMessage}</span>
            <button
              type="button"
              className="alert-close"
              onClick={() => setSuccessMessage('')}
              aria-label="Dismiss success message"
            >
              &times;
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="alert alert-error" role="alert">
            <span>{errorMessage}</span>
            <button
              type="button"
              className="alert-close"
              onClick={() => setErrorMessage('')}
              aria-label="Dismiss error message"
            >
              &times;
            </button>
          </div>
        )}

        <section className="card form-card" aria-labelledby="form-heading">
          <div className="card-header">
            <h2 id="form-heading">
              {editingId !== null
                ? `Edit Registration #${editingId}`
                : 'New Registration'}
            </h2>
            {editingId !== null && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCancelEdit}
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="full_name">
                  Full Name <span className="required">*</span>
                </label>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  maxLength={100}
                  placeholder="e.g. Priya Sharma"
                  value={formData.full_name}
                  onChange={handleChange}
                  className={fieldErrors.full_name ? 'input-invalid' : ''}
                />
                {fieldErrors.full_name && (
                  <p className="field-error">{fieldErrors.full_name}</p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="email">
                  Email Address <span className="required">*</span>
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  maxLength={150}
                  placeholder="e.g. priya.sharma@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  className={fieldErrors.email ? 'input-invalid' : ''}
                />
                {fieldErrors.email && (
                  <p className="field-error">{fieldErrors.email}</p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="phone">
                  Phone Number <span className="required">*</span>
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  maxLength={20}
                  placeholder="e.g. +1 555-234-5678"
                  value={formData.phone}
                  onChange={handleChange}
                  className={fieldErrors.phone ? 'input-invalid' : ''}
                />
                {fieldErrors.phone && (
                  <p className="field-error">{fieldErrors.phone}</p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="date_of_birth">
                  Date of Birth <span className="required">*</span>
                </label>
                <input
                  id="date_of_birth"
                  name="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={handleChange}
                  className={fieldErrors.date_of_birth ? 'input-invalid' : ''}
                />
                {fieldErrors.date_of_birth && (
                  <p className="field-error">{fieldErrors.date_of_birth}</p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="gender">
                  Gender <span className="required">*</span>
                </label>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className={fieldErrors.gender ? 'input-invalid' : ''}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
                {fieldErrors.gender && (
                  <p className="field-error">{fieldErrors.gender}</p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="course">
                  Course / Department <span className="required">*</span>
                </label>
                <input
                  id="course"
                  name="course"
                  type="text"
                  maxLength={100}
                  list="course-suggestions"
                  placeholder="e.g. Computer Science"
                  value={formData.course}
                  onChange={handleChange}
                  className={fieldErrors.course ? 'input-invalid' : ''}
                />
                <datalist id="course-suggestions">
                  {COURSE_SUGGESTIONS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                {fieldErrors.course && (
                  <p className="field-error">{fieldErrors.course}</p>
                )}
              </div>

              <div className="form-field form-field-full">
                <label htmlFor="address">
                  Address <span className="required">*</span>
                </label>
                <textarea
                  id="address"
                  name="address"
                  rows={3}
                  placeholder="Street address, city, state/country, postal code"
                  value={formData.address}
                  onChange={handleChange}
                  className={fieldErrors.address ? 'input-invalid' : ''}
                />
                {fieldErrors.address && (
                  <p className="field-error">{fieldErrors.address}</p>
                )}
              </div>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? editingId !== null
                    ? 'Updating...'
                    : 'Submitting...'
                  : editingId !== null
                    ? 'Update Registration'
                    : 'Submit Registration'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isSubmitting}
                onClick={handleCancelEdit}
              >
                {editingId !== null ? 'Cancel' : 'Clear Form'}
              </button>
            </div>
          </form>
        </section>

        <section className="card table-card" aria-labelledby="records-heading">
          <div className="card-header">
            <div className="table-title-group">
              <h2 id="records-heading">Registered Users</h2>
              <span className="count-badge">{registrations.length}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={fetchRegistrations}
              disabled={isLoadingList}
            >
              {isLoadingList ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {isLoadingList && registrations.length === 0 ? (
            <p className="empty-state">Loading registrations...</p>
          ) : registrations.length === 0 ? (
            <p className="empty-state">
              No registrations found yet. Submit the form above to add the first
              record.
            </p>
          ) : (
            <div className="table-responsive">
              <table className="registrations-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Date of Birth</th>
                    <th>Gender</th>
                    <th>Course / Dept</th>
                    <th>Address</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((row) => (
                    <tr
                      key={row.id}
                      className={editingId === row.id ? 'row-editing' : ''}
                    >
                      <td>#{row.id}</td>
                      <td className="cell-strong">{row.full_name}</td>
                      <td>{row.email}</td>
                      <td>{row.phone || '—'}</td>
                      <td>{formatDate(row.date_of_birth)}</td>
                      <td>{row.gender || '—'}</td>
                      <td>{row.course || '—'}</td>
                      <td className="cell-address">{row.address || '—'}</td>
                      <td className="cell-nowrap">
                        {formatTimestamp(row.created_at)}
                      </td>
                      <td className="cell-actions">
                        <button
                          type="button"
                          className="btn btn-edit btn-xs"
                          onClick={() => handleEditClick(row)}
                          disabled={deletingId === row.id}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-xs"
                          onClick={() => handleDelete(row)}
                          disabled={deletingId === row.id}
                        >
                          {deletingId === row.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
