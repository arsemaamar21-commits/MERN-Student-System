const nodemailer = require("nodemailer");

const isStudentEmailConfigured = () => Boolean(
    process.env.SMTP_HOST &&
    Number.isInteger(Number(process.env.SMTP_PORT)) &&
    Number(process.env.SMTP_PORT) >= 1 &&
    Number(process.env.SMTP_PORT) <= 65535 &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASSWORD
);

const sendStudentSetupCode = async (email, code) => {
    if (!isStudentEmailConfigured()) {
        throw new Error("SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD must be configured");
    }

    const port = Number(process.env.SMTP_PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("SMTP_PORT must be a valid port number");
    }

    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: process.env.SMTP_SECURE === "true" || port === 465,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD
        }
    });

    await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: email,
        subject: "StudentHub password setup code",
        text: `Your password setup code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`
    });
};

module.exports = {
    isStudentEmailConfigured,
    sendStudentSetupCode
};
