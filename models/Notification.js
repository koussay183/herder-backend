const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    title : {
        type : String,
        require : true
    },
    type : {
        type : String ,
        enum : ["jobApply","contactMessage","sessionReservation"],
        require : true
    },
    read: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('notifcation',notificationSchema);