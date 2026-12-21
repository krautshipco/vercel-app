// index.js
import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import { z } from 'zod';
import { User } from './models/user/user.js';

const app = express();
app.use(cors({ origin: `${process.env.CORS_HOST}` })); // Add origin
app.use(express.json());

// validation schema
const userValidationSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long'),
  email: z.string().email('Please provide a valid email address'),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{9,14}$/, 'Phone must be 10 digits'),
});

// 2. POST User
app.post('/api/users', async (req, res) => {
  try {
    // Validate incoming request body
    const validationResult = userValidationSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: validationResult.error.flatten().fieldErrors,
      });
    }

    const { name, email, phone } = validationResult.data;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'A user with this email already exists' });
    }

    // Save to MongoDB
    const newUser = await User.create({ name, email, phone });

    return res.status(201).json({
      message: 'User created successfully',
      user: newUser,
    });
  } catch (error) {
    console.error('Error creating user:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// 3. Connect to MongoDB and start the server
const PORT = process.env.PORT || 3000;

mongoose
  .connect(process.env.MONGO_URI, {
    user: process.env.MONGO_USER,
    pass: process.env.MONGO_PASS,
  })
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`Server running on ${process.env.HOST}:${PORT}`));
  })
  .catch((err) => console.error('MongoDB connection error:', process.env.MONGO_URI, err));
