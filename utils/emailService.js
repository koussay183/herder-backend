const nodemailer = require('nodemailer');

// Create transporter for Gmail
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'koussaybnit@gmail.com',
    pass: 'buab xlwx sdcx nfnl'
  }
});

// Function to send contact message notification email
const sendContactMessageEmail = async (contactData) => {
  try {
    const { name, email, message } = contactData;

    const mailOptions = {
      from: 'koussaybnit@gmail.com',
      to: process.env.EMAIL_TO, // Send to yourself
      subject: `New Contact Message from ${name} - Herder | Yassmine For Working Abored`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa;">
          <div style="background-color: #16a34a; color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">Herder | Yassmine For Working Abored</h1>
            <p style="margin: 5px 0 0 0; font-size: 14px;">New Contact Message Received</p>
          </div>

          <div style="background-color: white; padding: 30px; margin: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h2 style="color: #16a34a; margin-top: 0; border-bottom: 2px solid #16a34a; padding-bottom: 10px;">
              📬 New Message from ${name}
            </h2>

            <div style="background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 5px; border-left: 4px solid #16a34a;">
              <h3 style="color: #16a34a; margin-top: 0;">Sender Information:</h3>
              <p style="margin: 8px 0;"><strong>👤 Name:</strong> ${name}</p>
              <p style="margin: 8px 0;"><strong>📧 Email:</strong> <a href="mailto:${email}" style="color: #16a34a;">${email}</a></p>
            </div>

            <div style="background-color: white; padding: 20px; margin: 20px 0; border: 1px solid #e9ecef; border-radius: 5px;">
              <h3 style="color: #16a34a; margin-top: 0;">💬 Message:</h3>
              <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; border-left: 4px solid #16a34a; white-space: pre-wrap; line-height: 1.6;">
                ${message}
              </div>
            </div>

            <div style="background-color: #16a34a; color: white; padding: 15px; margin: 20px 0; border-radius: 5px; text-align: center; font-size: 12px;">
              <p style="margin: 0;"><strong>🕒 Received on:</strong> ${new Date().toLocaleString()}</p>
              <p style="margin: 5px 0 0 0;">This is an automated notification from Herder | Yassmine For Working Abored contact form.</p>
            </div>
          </div>

          <div style="text-align: center; padding: 20px; color: #6c757d; font-size: 12px;">
            <p>© 2025 Herder | Yassmine For Working Abored. All rights reserved.</p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Contact message email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending contact message email:', error);
    return { success: false, error: error.message };
  }
};

// Function to send job application notification email
const sendJobApplicationEmail = async (applicationData) => {
  try {
    const { applicant, job, coverLetter, referenceId } = applicationData;

    const mailOptions = {
      from: 'koussaybnit@gmail.com',
      to: process.env.EMAIL_TO, // Send to yourself
      subject: `New Job Application from ${applicant.name} - Herder | Yassmine For Working Abored`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa;">
          <div style="background-color: #16a34a; color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">Herder | Yassmine For Working Abored</h1>
            <p style="margin: 5px 0 0 0; font-size: 14px;">New Job Application Received</p>
          </div>

          <div style="background-color: white; padding: 30px; margin: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h2 style="color: #16a34a; margin-top: 0; border-bottom: 2px solid #16a34a; padding-bottom: 10px;">
              📋 New Application for: ${job.title}
            </h2>

            <div style="background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 5px; border-left: 4px solid #16a34a;">
              <h3 style="color: #16a34a; margin-top: 0;">👤 Applicant Information:</h3>
              <p style="margin: 8px 0;"><strong>Name:</strong> ${applicant.name}</p>
              <p style="margin: 8px 0;"><strong>Email:</strong> <a href="mailto:${applicant.email}" style="color: #16a34a;">${applicant.email}</a></p>
              <p style="margin: 8px 0;"><strong>Phone:</strong> ${applicant.phone || 'Not provided'}</p>
              <p style="margin: 8px 0;"><strong>Country:</strong> ${applicant.country}</p>
            </div>

            <div style="background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 5px; border-left: 4px solid #16a34a;">
              <h3 style="color: #16a34a; margin-top: 0;">💼 Job Details:</h3>
              <p style="margin: 8px 0;"><strong>Position:</strong> ${job.title}</p>
              <p style="margin: 8px 0;"><strong>Location:</strong> ${job.city}, ${job.country}</p>
              <p style="margin: 8px 0;"><strong>Category:</strong> ${job.category}</p>
              <p style="margin: 8px 0;"><strong>Reference ID:</strong> ${referenceId}</p>
            </div>

            ${coverLetter ? `
            <div style="background-color: white; padding: 20px; margin: 20px 0; border: 1px solid #e9ecef; border-radius: 5px;">
              <h3 style="color: #16a34a; margin-top: 0;">📝 Cover Letter:</h3>
              <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; border-left: 4px solid #16a34a; white-space: pre-wrap; line-height: 1.6;">
                ${coverLetter}
              </div>
            </div>
            ` : ''}

            <div style="background-color: #16a34a; color: white; padding: 15px; margin: 20px 0; border-radius: 5px; text-align: center; font-size: 12px;">
              <p style="margin: 0;"><strong>🕒 Application Received on:</strong> ${new Date().toLocaleString()}</p>
              <p style="margin: 5px 0 0 0;">This is an automated notification from Herder | Yassmine For Working Abored job portal.</p>
            </div>
          </div>

          <div style="text-align: center; padding: 20px; color: #6c757d; font-size: 12px;">
            <p>© 2025 Herder | Yassmine For Working Abored. All rights reserved.</p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Job application email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending job application email:', error);
    return { success: false, error: error.message };
  }
};

// Function to send session reservation notification email
const sendSessionReservationEmail = async (reservationData) => {
  try {
    const { applicant, session, application } = reservationData;

    const mailOptions = {
      from: 'koussaybnit@gmail.com',
      to: process.env.EMAIL_TO, // Send to yourself
      subject: `New Session Reservation from ${applicant.name} - Herder | Yassmine For Working Abored`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa;">
          <div style="background-color: #16a34a; color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">Herder | Yassmine For Working Abored</h1>
            <p style="margin: 5px 0 0 0; font-size: 14px;">New Session Reservation Received</p>
          </div>

          <div style="background-color: white; padding: 30px; margin: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h2 style="color: #16a34a; margin-top: 0; border-bottom: 2px solid #16a34a; padding-bottom: 10px;">
              📅 New Session Reservation
            </h2>

            <div style="background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 5px; border-left: 4px solid #16a34a;">
              <h3 style="color: #16a34a; margin-top: 0;">👤 Applicant Information:</h3>
              <p style="margin: 8px 0;"><strong>Name:</strong> ${applicant.name}</p>
              <p style="margin: 8px 0;"><strong>Email:</strong> <a href="mailto:${applicant.email}" style="color: #16a34a;">${applicant.email}</a></p>
              <p style="margin: 8px 0;"><strong>Phone:</strong> ${applicant.phone || 'Not provided'}</p>
              <p style="margin: 8px 0;"><strong>Country:</strong> ${applicant.country}</p>
            </div>

            <div style="background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 5px; border-left: 4px solid #16a34a;">
              <h3 style="color: #16a34a; margin-top: 0;">🎓 Session Details:</h3>
              <p style="margin: 8px 0;"><strong>Session Name:</strong> ${session.name}</p>
              <p style="margin: 8px 0;"><strong>Language:</strong> ${session.levelId.languageId.name}</p>
              <p style="margin: 8px 0;"><strong>Level:</strong> ${session.levelId.name} (${session.levelId.level.code})</p>
              <p style="margin: 8px 0;"><strong>Session Type:</strong> ${session.type}</p>
              <p style="margin: 8px 0;"><strong>Start Date:</strong> ${new Date(session.schedule.startDate).toLocaleDateString()}</p>
              <p style="margin: 8px 0;"><strong>Start Time:</strong> ${session.schedule.startTime}</p>
              <p style="margin: 8px 0;"><strong>Duration:</strong> ${session.schedule.duration} minutes</p>
            </div>

            <div style="background-color: #f8f9fa; padding: 20px; margin: 20px 0; border-radius: 5px; border-left: 4px solid #16a34a;">
              <h3 style="color: #16a34a; margin-top: 0;">📋 Application Status:</h3>
              <p style="margin: 8px 0;"><strong>Reference ID:</strong> ${application.referenceId}</p>
              <p style="margin: 8px 0;"><strong>Status:</strong> 
                <span style="background-color: ${application.status === 'enrolled' ? '#d4edda' : '#fff3cd'}; 
                             color: ${application.status === 'enrolled' ? '#155724' : '#856404'}; 
                             padding: 2px 8px; border-radius: 3px; font-weight: bold;">
                  ${application.status === 'enrolled' ? 'Enrolled' : 'Waitlisted'}
                </span>
              </p>
              ${application.waitingListPosition ? 
                `<p style="margin: 8px 0;"><strong>Waiting List Position:</strong> ${application.waitingListPosition}</p>` : 
                ''}
            </div>

            ${application.message ? `
            <div style="background-color: white; padding: 20px; margin: 20px 0; border: 1px solid #e9ecef; border-radius: 5px;">
              <h3 style="color: #16a34a; margin-top: 0;">💬 Additional Message:</h3>
              <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; border-left: 4px solid #16a34a; white-space: pre-wrap; line-height: 1.6;">
                ${application.message}
              </div>
            </div>
            ` : ''}

            <div style="background-color: #16a34a; color: white; padding: 15px; margin: 20px 0; border-radius: 5px; text-align: center; font-size: 12px;">
              <p style="margin: 0;"><strong>🕒 Reservation Received on:</strong> ${new Date().toLocaleString()}</p>
              <p style="margin: 5px 0 0 0;">This is an automated notification from Herder | Yassmine For Working Abored language learning platform.</p>
            </div>
          </div>

          <div style="text-align: center; padding: 20px; color: #6c757d; font-size: 12px;">
            <p>© 2025 Herder | Yassmine For Working Abored. All rights reserved.</p>
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Session reservation email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending session reservation email:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendContactMessageEmail,
  sendJobApplicationEmail,
  sendSessionReservationEmail
};