const { supabaseAnon, supabaseAdmin } = require("../config/supabaseClient");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();

/* ================= LOGIN ================= */

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const { data: users, error } = await supabaseAnon
      .from("users")
      .select("*")
      .eq("email", email.trim().toLowerCase())
      .limit(1);

    if (error || !users || users.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = users[0];
    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        id: user.id,
        is_admin: user.is_admin,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // ✅ DEBUG LINE ADDED
    console.log("TOKEN GENERATED:", token);

    res.json({
      message: "Login successful",
      token,
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.is_admin ? "admin" : "student",
    });
  } catch (err) {
    res.status(500).json({ message: "Login failed" });
  }
};

/* ================= GET PROFILE ================= */

exports.getProfile = async (req, res) => {
  try {
    const { userId } = req.params;

    const { data: user, error } = await supabaseAnon
      .from("users")
      .select("*")
      .eq("id", userId)
      .single();

    if (error || !user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch profile" });
  }
};

/* ================= UPDATE PROFILE ================= */

exports.updateProfile = async (req, res) => {
  try {
    const { userId, ...updates } = req.body;

    const { data: updatedUser, error } = await supabaseAnon
      .from("users")
      .update(updates)
      .eq("id", userId)
      .select()
      .single();

    if (error) {
      return res.status(500).json({ message: "Failed to update profile" });
    }

    res.json({
      message: "Profile updated successfully",
      user: updatedUser,
    });
  } catch (err) {
    res.status(500).json({ message: "Update failed" });
  }
};

/* ================= UPLOAD CV ================= */

exports.uploadCV = async (req, res) => {
  try {
    const { userId, fileName, fileData, fileType } = req.body;

    const buffer = Buffer.from(fileData, "base64");
    const filePath = `${userId}/${fileName}`;

    await supabaseAdmin.storage
      .from("resumes")
      .upload(filePath, buffer, { contentType: fileType, upsert: true });

    const { data } = supabaseAdmin.storage
      .from("resumes")
      .getPublicUrl(filePath);

    await supabaseAdmin
      .from("users")
      .update({ cv_url: data.publicUrl })
      .eq("id", userId);

    res.json({
      message: "CV uploaded successfully",
      cv_url: data.publicUrl,
    });
  } catch (err) {
    res.status(500).json({ message: "Upload failed" });
  }
};

/* ================= DELETE CV ================= */

exports.deleteCV = async (req, res) => {
  try {
    const { userId } = req.body;

    const { data: user } = await supabaseAdmin
      .from("users")
      .select("cv_url")
      .eq("id", userId)
      .single();

    if (!user?.cv_url) {
      return res.status(404).json({ message: "No CV found" });
    }

    const filePath = user.cv_url.split("/").slice(-2).join("/");

    await supabaseAdmin.storage.from("resumes").remove([filePath]);

    await supabaseAdmin
      .from("users")
      .update({ cv_url: null })
      .eq("id", userId);

    res.json({ message: "CV deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Delete failed" });
  }
};
