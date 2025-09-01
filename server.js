// 1. Import Libraries
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const { MongoMemoryServer } = require('mongodb-memory-server');
require('dotenv').config();

// 2. Create Express App
const app = express();
const PORT = process.env.PORT || 3001;

// 3. Middleware
app.use(cors({ origin: 'http://localhost:3001', credentials: true }));
app.use(express.json());
app.use(express.static('public'));

// 4. Database Setup
let mongoServer;

async function startDatabase() {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    
    await mongoose.connect(mongoUri);
    console.log("Connected to LOCAL MongoDB");
    await createSampleData();
}

// 5. Import Models
const User = require('./models/User');
const Item = require('./models/Item');
const BorrowRequest = require('./models/BorrowRequest');
const Review = require('./models/Review');

// 6. Sample Data
async function createSampleData() {
    try {
        // Create sample users
        const hashedPassword = await bcrypt.hash('password123', 10);
        const users = [
            {
                name: 'John Doe',
                email: 'john@example.com',
                password: hashedPassword,
                trustScore: 4.8,
                bio: 'I love lending tools and helping neighbors!',
                location: 'New York'
            },
            {
                name: 'Sarah Smith',
                email: 'sarah@example.com',
                password: hashedPassword,
                trustScore: 4.9,
                bio: 'Photography enthusiast with gear to share',
                location: 'Los Angeles'
            }
        ];

        const createdUsers = await User.insertMany(users);

        // Create sample items
        const items = [
            {
                name: 'Power Drill',
                description: 'Heavy duty power drill with various bits',
                category: 'Tools',
                owner: createdUsers[0]._id,
                dailyRate: 5,
                depositAmount: 50,
                condition: 'Like New'
            },
            {
                name: 'Camera Lens',
                description: 'Canon 50mm portrait lens',
                category: 'Electronics',
                owner: createdUsers[1]._id,
                dailyRate: 10,
                depositAmount: 100,
                condition: 'Excellent'
            },
            {
                name: 'Programming Books',
                description: 'Collection of JavaScript and Node.js books',
                category: 'Books',
                owner: createdUsers[0]._id,
                dailyRate: 2,
                depositAmount: 20,
                condition: 'Good'
            }
        ];

        await Item.insertMany(items);
        console.log('Sample data created successfully!');
    } catch (error) {
        console.log('Sample data already exists');
    }
}

// 7. ROUTES

// 7.1 Auth Routes
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: 'User already exists' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ name, email, password: hashedPassword });
        await newUser.save();

        res.status(201).json({ message: 'User created successfully!', userId: newUser._id });
    } catch (error) {
        res.status(500).json({ message: 'Server error during registration' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: 'Invalid credentials' });

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) return res.status(400).json({ message: 'Invalid credentials' });

        res.json({ 
            message: 'Login successful!',
            user: { 
                id: user._id, 
                name: user.name, 
                email: user.email, 
                trustScore: user.trustScore,
                bio: user.bio,
                location: user.location
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error during login' });
    }
});

// 7.2 Item Routes
app.get('/api/items', async (req, res) => {
    try {
        const items = await Item.find().populate('owner', 'name trustScore location');
        res.json(items);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching items' });
    }
});

app.post('/api/items', async (req, res) => {
    try {
        const { name, description, category, ownerId, dailyRate, depositAmount, condition } = req.body;
        const newItem = new Item({ name, description, category, owner: ownerId, dailyRate, depositAmount, condition });
        await newItem.save();
        res.status(201).json(newItem);
    } catch (error) {
        res.status(400).json({ message: 'Error creating item' });
    }
});

// 7.3 Borrow Request Routes
app.post('/api/borrow-requests', async (req, res) => {
    try {
        const { itemId, borrowerId, startDate, endDate, message } = req.body;
        
        const item = await Item.findById(itemId).populate('owner');
        if (!item) return res.status(404).json({ message: 'Item not found' });
        if (!item.availability) return res.status(400).json({ message: 'Item not available' });

        const days = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24));
        const totalCost = days * item.dailyRate;

        const borrowRequest = new BorrowRequest({
            item: itemId,
            borrower: borrowerId,
            owner: item.owner._id,
            startDate,
            endDate,
            totalCost,
            message
        });

        await borrowRequest.save();
        res.status(201).json(borrowRequest);
    } catch (error) {
        res.status(500).json({ message: 'Error creating borrow request' });
    }
});

app.get('/api/borrow-requests/user/:userId', async (req, res) => {
    try {
        const requests = await BorrowRequest.find({
            $or: [{ borrower: req.params.userId }, { owner: req.params.userId }]
        })
        .populate('item borrower owner', 'name email trustScore');
        res.json(requests);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching requests' });
    }
});

app.put('/api/borrow-requests/:requestId', async (req, res) => {
    try {
        const { status } = req.body;
        const request = await BorrowRequest.findByIdAndUpdate(
            req.params.requestId,
            { status },
            { new: true }
        ).populate('item borrower owner');

        if (status === 'approved') {
            await Item.findByIdAndUpdate(request.item._id, { availability: false });
        }

        res.json(request);
    } catch (error) {
        res.status(500).json({ message: 'Error updating request' });
    }
});

// 7.4 Review Routes
app.post('/api/reviews', async (req, res) => {
    try {
        const { reviewerId, reviewedUserId, rating, comment, borrowRequestId } = req.body;
        
        const review = new Review({
            reviewer: reviewerId,
            reviewedUser: reviewedUserId,
            rating,
            comment,
            borrowRequest: borrowRequestId
        });

        await review.save();

        // Update trust score
        const userReviews = await Review.find({ reviewedUser: reviewedUserId });
        const averageRating = userReviews.reduce((sum, rev) => sum + rev.rating, 0) / userReviews.length;
        await User.findByIdAndUpdate(reviewedUserId, { trustScore: averageRating });

        res.status(201).json(review);
    } catch (error) {
        res.status(500).json({ message: 'Error creating review' });
    }
});

// 7.5 User Routes
app.get('/api/users/:userId', async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });
        
        const reviews = await Review.find({ reviewedUser: req.params.userId })
            .populate('reviewer', 'name');
        
        res.json({ user, reviews });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching user' });
    }
});

// 8. Start Server
startDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
        console.log('✅ All features enabled:');
        console.log('   ✅ User Authentication');
        console.log('   ✅ Item Management');
        console.log('   ✅ Borrow Requests');
        console.log('   ✅ Review System');
        console.log('   ✅ Trust Scoring');
        console.log('   ✅ Payment Calculations');
    });
}).catch(console.error);