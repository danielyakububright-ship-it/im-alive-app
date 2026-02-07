const https = require('https');

exports.handler = async (event, context) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ message: 'Method Not Allowed' })
    };
  }

  try {
    const { checkInData, contacts } = JSON.parse(event.body);

    // Validate input
    if (!checkInData || !contacts || contacts.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Missing required data' })
      };
    }

    // Get Resend API key from environment variable
    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    
    if (!RESEND_API_KEY) {
      console.error('RESEND_API_KEY not configured');
      return {
        statusCode: 500,
        body: JSON.stringify({ message: 'Email service not configured' })
      };
    }

    // Format the check-in time
    const checkInTime = new Date(checkInData.timestamp).toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Build email subject
    let subject = `✓ Check-in Received - ${checkInData.type.charAt(0).toUpperCase() + checkInData.type.slice(1)}`;
    if (checkInData.status === 'sick') {
      subject = `⚠ Check-in Received - Feeling Sick`;
    }

    // Build email HTML body
    let emailHTML = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px;">💚 I'm Alive Check-In</h1>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
          <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #333; margin-top: 0;">Check-in Received</h2>
            <p style="color: #666; line-height: 1.6;">
              <strong>Time:</strong> ${checkInTime}<br>
              <strong>Type:</strong> ${checkInData.type.charAt(0).toUpperCase() + checkInData.type.slice(1)} Check-in<br>
              <strong>Status:</strong> ${checkInData.status === 'sick' ? '🤒 Feeling Sick' : '😊 Healthy'}
            </p>
    `;

    if (checkInData.status === 'sick' && checkInData.sickMessage) {
      emailHTML += `
            <div style="background: #fff8e6; border-left: 4px solid #f39c12; padding: 15px; margin: 15px 0;">
              <strong style="color: #856404;">Health Note:</strong>
              <p style="color: #856404; margin: 5px 0 0 0;">${checkInData.sickMessage}</p>
            </div>
      `;
    }

    if (checkInData.optionalMessage) {
      emailHTML += `
            <div style="background: #e7f3ff; border-left: 4px solid #2196F3; padding: 15px; margin: 15px 0;">
              <strong style="color: #0c5460;">Message:</strong>
              <p style="color: #0c5460; margin: 5px 0 0 0;">${checkInData.optionalMessage}</p>
            </div>
      `;
    }

    emailHTML += `
          </div>
          
          <div style="text-align: center; color: #666; font-size: 14px;">
            <p>This is an automated notification from the I'm Alive Check-In system.</p>
          </div>
        </div>
      </div>
    `;

    // Plain text version
    let emailText = `I'm Alive Check-In Received\n\n`;
    emailText += `Time: ${checkInTime}\n`;
    emailText += `Type: ${checkInData.type.charAt(0).toUpperCase() + checkInData.type.slice(1)} Check-in\n`;
    emailText += `Status: ${checkInData.status === 'sick' ? 'Feeling Sick' : 'Healthy'}\n\n`;
    
    if (checkInData.status === 'sick' && checkInData.sickMessage) {
      emailText += `Health Note: ${checkInData.sickMessage}\n\n`;
    }
    
    if (checkInData.optionalMessage) {
      emailText += `Message: ${checkInData.optionalMessage}\n\n`;
    }

    // Send email to each contact using Resend API
    const emailPromises = contacts.map(email => {
      return sendEmail(RESEND_API_KEY, {
        from: 'I\'m Alive Check-In <onboarding@resend.dev>',
        to: email,
        subject: subject,
        html: emailHTML,
        text: emailText
      });
    });

    await Promise.all(emailPromises);

    return {
      statusCode: 200,
      body: JSON.stringify({ 
        message: 'Notifications sent successfully',
        contactsNotified: contacts.length
      })
    };

  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        message: 'Failed to send notifications',
        error: error.message 
      })
    };
  }
};

// Function to send email via Resend API
function sendEmail(apiKey, emailData) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(emailData);

    const options = {
      hostname: 'api.resend.com',
      path: '/emails',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    };

    const req = https.request(options, (res) => {
      let body = '';

      res.on('data', (chunk) => {
        body += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200) {
          resolve(JSON.parse(body));
        } else {
          reject(new Error(`Email API error: ${body}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(data);
    req.end();
  });
}
```

---

## **CODE 4: .gitignore**
```
node_modules/
.env
.netlify/
*.log
.DS_Store