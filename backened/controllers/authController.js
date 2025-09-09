const User = require("../models/user");
const path = require("path");
const { check, validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");

exports.getLoginPage = (req, res) => {
  res.render("login", {
    errors: [], // always an array
    oldInput: { email: "" } // always an object
  });
};

exports.postLoginPage = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(422).render("login", {
      errors: [{ msg: "User does not exist" }],
      oldInput: { email },
    });
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(422).render("login", {
      errors: [{ msg: "Invalid password" }],
      oldInput: { email },
    });
  }
  req.session.username = user.username;
  res.redirect("/chat");
};

exports.getRegisterPage = (req, res) => {
  res.render("register", {
    errors: [],
    oldInput: {}
  });
};

exports.postRegisterPage = [
  check("username")
    .trim()
    .notEmpty()
    .withMessage("Username is required")
    .isLength({ min: 3 })
    .withMessage("Username must be at least 3 characters long")
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage("Username must contain only letters and spaces"),
  check("email")
    .isEmail()
    .withMessage("Invalid email address")
    .normalizeEmail(),
  check("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long")
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter")
    .matches(/[a-z]/)
    .withMessage("Password must contain at least one lowercase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number")
    .matches(/[@$!%*?&]/)
    .withMessage("Password must contain at least one special character")
    .trim(),
  check("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Passwords do not match");
    }
    return true;
  }),
  async (req, res) => {
    const { username, email, password } = req.body;
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render("register", {
        errors: errors.array(),
        oldInput: { username, email, password },
      });
    }
    bcrypt
      .hash(password, 12)
      .then((hashedPassword) => {
        const user = new User({ username, email, password: hashedPassword });
        return user.save();
      })
      .then(() => {
        res.redirect("login");
      })
      .catch((err) => {
        res.status(422).render("register", {
          errors: [{ msg: err.message }], // ✅ fixed
          oldInput: { username, email },
        });
      });
  },
];

exports.getChatPage = (req, res) => {
  if (!req.session.username) {
    return res.redirect("/login");
  }
  res.sendFile(path.join(__dirname, "../../frontened/index.html"));
};

exports.postLogout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.log(err);
    }
    res.redirect("/login");
  });
};
