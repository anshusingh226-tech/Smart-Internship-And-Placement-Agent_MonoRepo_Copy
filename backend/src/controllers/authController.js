const { supabaseAnon } = require("../config/supabaseClient");
const bcrypt = require("bcrypt");
require("dotenv").config();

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

    if (!users || users.length === 0) {
      console.log(`Auto-signup: Creating new user for ${trimmedEmail}`);

      try {
        const hashedPassword = await bcrypt.hash(trimmedPassword, 10);

        const { data: newUser, error: insertError } = await supabaseAnon
          .from("users")
          .insert([
            {
              email: trimmedEmail,
              password: hashedPassword,
              is_admin: false,
              name: trimmedEmail.split('@')[0]
            }
          ])
          .select()
          .single();

        if (insertError) {
          console.error("Supabase insert error:", insertError);

          if (insertError.code === '23505') {
            return res.status(409).json({
              message: "An account with this email already exists"
            });
          }

          return res.status(500).json({
            message: "Failed to create account. Please try again."
          });
        }

        console.log(`User created successfully: ${newUser.id}`);
        return res.status(201).json({
          message: "Account created successfully! Welcome aboard!",
          userId: newUser.id,
          email: newUser.email,
          name: newUser.name,
          role: "student"
        });

      } catch (hashError) {
        console.error("Password hashing error:", hashError);
        return res.status(500).json({
          message: "An error occurred during account creation"
        });
      }
    }

    const user = users[0];

    try {
      const isPasswordValid = await bcrypt.compare(trimmedPassword, user.password);

      if (!isPasswordValid) {
        console.log(`Failed login attempt for ${trimmedEmail}`);
        return res.status(401).json({
          message: "Invalid email or password"
        });
      }

      const role = user.is_admin ? "admin" : "student";
      console.log(`Successful login: ${trimmedEmail} as ${role}`);

      res.json({
        message: "Login successful",
        userId: user.id,
        email: user.email,
        name: user.name,
        role: role
      });

    } catch (compareError) {
      console.error("Password comparison error:", compareError);
      return res.status(500).json({
        message: "An error occurred during login"
      });
    }

  } catch (err) {
    console.error("Unexpected login error:", err);
    res.status(500).json({
      message: "An unexpected error occurred. Please try again later."
    });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;

    if (!userId || !currentPassword || !newPassword) {
      return res.status(400).json({
        message: "User ID, current password, and new password are required"
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "New password must be at least 6 characters long"
      });
    }

    const hasLetter = /[a-zA-Z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);

    if (!hasLetter || !hasNumber) {
      return res.status(400).json({
        message: "New password must contain at least one letter and one number"
      });
    }

    const { data: users, error: queryError } = await supabaseAnon
      .from("users")
      .select("*")
      .eq("id", userId)
      .limit(1);

    if (queryError || !users || users.length === 0) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const user = users[0];

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);

    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        message: "Current password is incorrect"
      });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    const { error: updateError } = await supabaseAnon
      .from("users")
      .update({ password: hashedNewPassword })
      .eq("id", userId);

    if (updateError) {
      console.error("Password update error:", updateError);
      return res.status(500).json({
        message: "Failed to update password"
      });
    }

    console.log(`Password changed successfully for user: ${userId}`);
    res.json({
      message: "Password updated successfully"
    });

  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({
      message: "An unexpected error occurred"
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { userId, name, phone, education, university, graduation_year, skills, career_goal } = req.body;

    if (!userId) {
      return res.status(400).json({
        message: "User ID is required"
      });
    }

    const updates = {};
    if (name !== undefined) updates.name = name.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (education !== undefined) updates.education = education.trim();
    if (university !== undefined) updates.university = university.trim();
    if (graduation_year !== undefined) updates.graduation_year = graduation_year.trim();
    if (skills !== undefined) updates.skills = skills.trim();
    if (career_goal !== undefined) updates.career_goal = career_goal.trim();

    const { data: updatedUser, error } = await supabaseAnon
      .from("users")
      .update(updates)
      .eq("id", userId)
      .select()
      .single();

    if (error) {
      console.error("Profile update error:", error);
      return res.status(500).json({
        message: "Failed to update profile"
      });
    }

    console.log(`Profile updated successfully for user: ${userId}`);
    res.json({
      message: "Profile updated successfully",
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        education: updatedUser.education,
        university: updatedUser.university,
        graduation_year: updatedUser.graduation_year,
        skills: updatedUser.skills,
        career_goal: updatedUser.career_goal
      }
    });

  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({
      message: "An unexpected error occurred"
    });
  }
};

exports.uploadCV = async (req, res) => {
  try {
    const { userId, fileName, fileData, fileType } = req.body;

    if (!userId || !fileName || !fileData) {
      return res.status(400).json({
        message: "User ID, file name, and file data are required"
      });
    }

    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(fileType)) {
      return res.status(400).json({
        message: "Only PDF, DOC, and DOCX files are allowed"
      });
    }

    const fileBuffer = Buffer.from(fileData, 'base64');

    const maxSize = 5 * 1024 * 1024;
    if (fileBuffer.length > maxSize) {
      return res.status(400).json({
        message: "File size must be less than 5MB"
      });
    }

    const { supabaseAdmin } = require("../config/supabaseClient");
    const filePath = `${userId}/${fileName}`;

    const { data: existingUser } = await supabaseAdmin
      .from("users")
      .select("cv_url")
      .eq("id", userId)
      .single();

    if (existingUser?.cv_url) {
      const oldPath = existingUser.cv_url.split('/').slice(-2).join('/');
      await supabaseAdmin.storage
        .from('resumes')
        .remove([oldPath]);
    }

    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('resumes')
      .upload(filePath, fileBuffer, {
        contentType: fileType,
        upsert: true
      });

    if (uploadError) {
      console.error("CV upload error:", uploadError);
      return res.status(500).json({
        message: "Failed to upload CV"
      });
    }

    const { data: { publicUrl } } = supabaseAdmin.storage
      .from('resumes')
      .getPublicUrl(filePath);

    const { error: updateError } = await supabaseAdmin
      .from("users")
      .update({ cv_url: publicUrl })
      .eq("id", userId);

    if (updateError) {
      console.error("CV URL update error:", updateError);
      return res.status(500).json({
        message: "Failed to update CV URL"
      });
    }

    console.log(`CV uploaded successfully for user: ${userId}`);
    res.json({
      message: "CV uploaded successfully",
      cv_url: publicUrl
    });

  } catch (err) {
    console.error("Upload CV error:", err);
    res.status(500).json({
      message: "An unexpected error occurred"
    });
  }
};

exports.deleteCV = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        message: "User ID is required"
      });
    }

    const { supabaseAdmin } = require("../config/supabaseClient");

    const { data: user } = await supabaseAdmin
      .from("users")
      .select("cv_url")
      .eq("id", userId)
      .single();

    if (!user?.cv_url) {
      return res.status(404).json({
        message: "No CV found"
      });
    }

    const filePath = user.cv_url.split('/').slice(-2).join('/');

    const { error: deleteError } = await supabaseAdmin.storage
      .from('resumes')
      .remove([filePath]);

    if (deleteError) {
      console.error("CV delete error:", deleteError);
      return res.status(500).json({
        message: "Failed to delete CV"
      });
    }

    await supabaseAdmin
      .from("users")
      .update({ cv_url: null })
      .eq("id", userId);

    console.log(`CV deleted successfully for user: ${userId}`);
    res.json({
      message: "CV deleted successfully"
    });

  } catch (err) {
    console.error("Delete CV error:", err);
    res.status(500).json({
      message: "An unexpected error occurred"
    });
  }
};
