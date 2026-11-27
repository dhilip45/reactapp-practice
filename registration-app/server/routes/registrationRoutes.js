const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ALLOWED_CHARS_REGEX = /^[+\d\s()-]{7,20}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const REGISTRATION_COLUMNS =
  'id, full_name, email, phone, date_of_birth, gender, course, address, created_at';

function normalizeOptionalString(value) {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isValidIsoDate(dateStr) {
  if (!DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function validateRegistrationPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  const fullName =
    typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const phone = normalizeOptionalString(body.phone);
  const dateOfBirth = normalizeOptionalString(body.date_of_birth);
  const gender = normalizeOptionalString(body.gender);
  const course = normalizeOptionalString(body.course);
  const address = normalizeOptionalString(body.address);

  if (!fullName) {
    return { error: 'Full name is required.' };
  }
  if (fullName.length > 100) {
    return { error: 'Full name must be 100 characters or fewer.' };
  }

  if (!email) {
    return { error: 'Email address is required.' };
  }
  if (email.length > 150 || !EMAIL_REGEX.test(email)) {
    return { error: 'Please provide a valid email address.' };
  }

  if (phone !== null) {
    const digitCount = phone.replace(/\D/g, '').length;
    if (
      phone.length > 20 ||
      !PHONE_ALLOWED_CHARS_REGEX.test(phone) ||
      digitCount < 7 ||
      digitCount > 15
    ) {
      return {
        error: 'Phone number must contain 7 to 15 digits and valid symbols.',
      };
    }
  }

  if (dateOfBirth !== null && !isValidIsoDate(dateOfBirth)) {
    return { error: 'Date of birth must be a valid date in YYYY-MM-DD format.' };
  }

  if (gender !== null && gender.length > 20) {
    return { error: 'Gender must be 20 characters or fewer.' };
  }

  if (course !== null && course.length > 100) {
    return { error: 'Course / Department must be 100 characters or fewer.' };
  }

  return {
    data: {
      full_name: fullName,
      email,
      phone,
      date_of_birth: dateOfBirth,
      gender,
      course,
      address,
    },
  };
}

function parseRegistrationId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

// Create a new registration
router.post('/', async (req, res, next) => {
  try {
    const validation = validateRegistrationPayload(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const {
      full_name,
      email,
      phone,
      date_of_birth,
      gender,
      course,
      address,
    } = validation.data;

    const [insertResult] = await pool.execute(
      `INSERT INTO registrations
        (full_name, email, phone, date_of_birth, gender, course, address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [full_name, email, phone, date_of_birth, gender, course, address]
    );

    const [rows] = await pool.execute(
      `SELECT ${REGISTRATION_COLUMNS} FROM registrations WHERE id = ?`,
      [insertResult.insertId]
    );

    return res.status(201).json({
      message: 'Registration saved successfully.',
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
});

// Retrieve all registrations
router.get('/', async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT ${REGISTRATION_COLUMNS} FROM registrations ORDER BY created_at DESC, id DESC`
    );

    return res.status(200).json({ data: rows });
  } catch (error) {
    return next(error);
  }
});

// Retrieve a single registration by ID
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseRegistrationId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Invalid registration ID.' });
    }

    const [rows] = await pool.execute(
      `SELECT ${REGISTRATION_COLUMNS} FROM registrations WHERE id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Registration not found.' });
    }

    return res.status(200).json({ data: rows[0] });
  } catch (error) {
    return next(error);
  }
});

// Update an existing registration by ID
router.put('/:id', async (req, res, next) => {
  try {
    const id = parseRegistrationId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Invalid registration ID.' });
    }

    const validation = validateRegistrationPayload(req.body);
    if (validation.error) {
      return res.status(400).json({ error: validation.error });
    }

    const {
      full_name,
      email,
      phone,
      date_of_birth,
      gender,
      course,
      address,
    } = validation.data;

    const [updateResult] = await pool.execute(
      `UPDATE registrations
       SET full_name = ?,
           email = ?,
           phone = ?,
           date_of_birth = ?,
           gender = ?,
           course = ?,
           address = ?
       WHERE id = ?`,
      [full_name, email, phone, date_of_birth, gender, course, address, id]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Registration not found.' });
    }

    const [rows] = await pool.execute(
      `SELECT ${REGISTRATION_COLUMNS} FROM registrations WHERE id = ?`,
      [id]
    );

    return res.status(200).json({
      message: 'Registration updated successfully.',
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
});

// Delete a registration by ID
router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseRegistrationId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Invalid registration ID.' });
    }

    const [deleteResult] = await pool.execute(
      'DELETE FROM registrations WHERE id = ?',
      [id]
    );

    if (deleteResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Registration not found.' });
    }

    return res.status(200).json({
      message: 'Registration deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
