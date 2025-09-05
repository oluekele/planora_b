// import { prisma } from '../config/db.js';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();
export const getAllUsers = async (req, res) => {
    try {
        const users = await prisma.user.findMany();
        res.json(users);
        console.log('All users', users);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
};
// GET /users/:id
export const getUserById = async (req, res) => {
    const userId = req.params.id; // keep as string
    if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
    }
    try {
        const user = await prisma.user.findUnique({
            where: { id: userId }, // string ID
        });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch user' });
    }
};
// PUT /users/:id
export const updateUser = async (req, res) => {
    const userId = req.params.id; // keep as string
    const { name, email, password } = req.body;
    if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
    }
    try {
        const existingUser = await prisma.user.findUnique({
            where: { id: userId },
        });
        if (!existingUser) {
            return res.status(404).json({ error: 'User not found' });
        }
        const updatedData = {};
        if (name)
            updatedData.name = name;
        if (email)
            updatedData.email = email;
        if (password) {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            updatedData.password = hashedPassword;
        }
        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updatedData,
        });
        res.json(updatedUser);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update user' });
    }
};
// DELETE /users/:id
export const deleteUser = async (req, res) => {
    const userId = req.params.id; // keep as string
    if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
    }
    try {
        const existingUser = await prisma.user.findUnique({
            where: { id: userId },
        });
        if (!existingUser) {
            return res.status(404).json({ error: 'User not found' });
        }
        await prisma.user.delete({
            where: { id: userId },
        });
        res.json({ message: 'User deleted successfully' });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
};
//# sourceMappingURL=user.controller.js.map