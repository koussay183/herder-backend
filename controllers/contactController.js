const ContactMessage = require('../models/ContactMessage');
const { getIO } = require("../config/socket");
const Notification = require("../models/Notification");
const { sendContactMessageEmail } = require('../utils/emailService');

const createContactMessage = async (req ,res ) => {
  try {
    const newMessage = new ContactMessage(req.body);
    await newMessage.save();

    // Send email notification
    const emailResult = await sendContactMessageEmail(req.body);
    if (!emailResult.success) {
      console.error('Failed to send contact email:', emailResult.error);
      // Don't fail the request if email fails, just log it
    }

    const notif = new Notification({
      title : req.body?.name + " Sent You a Message",
      type : "contactMessage"
    });
    await notif.save();

    getIO().to("admins").emit("adminNotification",{
      type : "contactMessage",
      title : req.body?.name + " Sent You a Message"
    });

    return res.status(201).json(newMessage);
  } catch (error) {
    return res.status(500).json({ error: 'Error creating contact message' });
  }
};

const getContactMessages = async (req, res) => {
  try {
    const messages = await ContactMessage.find();
    return res.status(200).json(messages);
  } catch (error) {
    return res.status(500).json({ error: 'Error fetching contact messages' });
  }
};

const getContactMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const message = await ContactMessage.findById(id);
    if (!message) {
      return res.status(404).json({ error: 'Contact message not found' });
    }
    return res.status(200).json(message);
  } catch (error) {
    return res.status(500).json({ error: 'Error fetching contact message' });
  }
};

const deleteContactMessage = async (req, res) => {
  try {
    const { id } = req.params;
    await ContactMessage.findByIdAndDelete(id);
    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({ error: 'Error deleting contact message' });
  }
};

const markMessageAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    await ContactMessage.findByIdAndUpdate(id, { status: 'read' });
    return res.status(200).json({ message: 'Message marked as read' });
  } catch (error) {
    return res.status(500).json({ error: 'Error marking message as read' });
  }
};

const archiveMessage = async (req, res) => {
  try {
    const { id } = req.params;
    await ContactMessage.findByIdAndUpdate(id, { status: 'archived' });
    return res.status(200).json({ message: 'Message archived' });
  } catch (error) {
    return res.status(500).json({ error: 'Error archiving message' });
  }
};

module.exports = {
  createContactMessage,
  getContactMessages,
  getContactMessage,
  deleteContactMessage,
  markMessageAsRead,
  archiveMessage
};
