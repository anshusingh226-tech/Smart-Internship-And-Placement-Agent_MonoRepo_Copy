const { supabaseAnon } = require("../config/supabaseClient");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();

/* ================================
   LOGIN (Auto-Signup Enabled)
================================ */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    if (trimmedPassword.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters long"
      });
    }

    const hasLetter = /[a-zA-Z]/.test(trimmedPassword);
    const hasNumber = /[0-9]/.test(trimmedPassword);

    if (!hasLetter || !hasNumber) {
      return res.status(400).json({
        message: "Password must contain at least one letter and one number"
      });
    }

    /* ================================
       Check if user exists
    ================================ */
    const { data: users, error: queryError } = await supabaseAnon
      .from("users")
      .select("*")
      .eq("email", trimmedEmail)
      .limit(1);

    if (queryError) {
      console.error("Supabase query error:", queryError);
      return res.status(500).json({
        message: "An error occurred. Please try again later."
      });
    }

    /* ================================
       Auto-Signup if not found
    ================================ */
    if (!users || users.length === 0) {
      try {
        const hashedPassword = await bcrypt.hash(trimmedPassword, 10);

        const { data: newUser, error: insertError } = await supabaseAnon
          .from("users")
          .insert([
            {
              email: trimmedEmail,
              password: hashedPassword,
              is_admin: false,
              name: trimmedEmail.split("@")[0]
            }
          ])
          .select()
          .single();

        if (insertError) {
          console.error("Supabase insert error:", insertError);
          return res.status(500).json({
            message: "Failed to create account"
          });
        }

        // Generate JWT
        const token = jwt.sign(
          {
            id: newUser.id,
            email: newUser.email,
            is_admin: newUser.is_admin
          },
          process.env.JWT_SECRET,
          { expiresIn: "7d" }
        );

        return res.status(201).json({
          message: "Account created successfully",
          token,
          userId: newUser.id,
          email: newUser.email,
          name: newUser.name,
          role: "student"
        });

      } catch (err) {
        console.error("Signup error:", err);
        return res.status(500).json({
          message: "Account creation failed"
        });
      }
    }

    /* ================================
       Login existing user
    ================================ */
    const user = users[0];

    const isPasswordValid = await bcrypt.compare(trimmedPassword, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const role = user.is_admin ? "admin" : "student";

    // Generate JWT
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        is_admin: user.is_admin
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      message: "Login successful",
      token,
      userId: user.id,
      email: user.email,
      name: user.name,
      role: role
    });

  } catch (err) {
    console.error("Unexpected login error:", err);
    return res.status(500).json({
      message: "An unexpected error occurred"
    });
  }
};


/* ================================
   CHANGE PASSWORD
================================ */
exports.changePassword = async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;

    if (!userId || !currentPassword || !newPassword) {
      return res.status(400).json({
        message: "User ID, current password, and new password are required"
      });
    }

    const { data: users } = await supabaseAnon
      .from("users")
      .select("*")
      .eq("id", userId)
      .limit(1);

    if (!users || users.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = users[0];

    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    await supabaseAnon
      .from("users")
      .update({ password: hashedNewPassword })
      .eq("id", userId);

    res.json({ message: "Password updated successfully" });

  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ message: "An unexpected error occurred" });
  }
};
