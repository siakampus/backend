const { BetterAuth } = require('betterauth');

// Initialize BetterAuth
const auth = new BetterAuth({
    userSchema: {
        name: { type: 'string', required: true },
        email: { type: 'string', required: true, unique: true },
        password: { type: 'string', required: true },
        studentNumber: { type: 'string', required: true, unique: true },
    },
    hashingAlgorithm: 'bcrypt', // Use bcrypt for password hashing
});

// Register a new user
async function registerUser(req, res) {
    const { name, email, password, studentNumber } = req.body;

    try {
        const user = await auth.register({ name, email, password, studentNumber });
        res.status(201).json({ message: 'User registered successfully', user });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
}

// Login user
async function loginUser(req, res) {
    const { email, password } = req.body;

    try {
        const user = await auth.login({ email, password });
        res.status(200).json({ message: 'Login successful', user });
    } catch (error) {
        res.status(401).json({ error: error.message });
    }
}

// Export the controller functions
module.exports = {
    registerUser,
    loginUser,
};