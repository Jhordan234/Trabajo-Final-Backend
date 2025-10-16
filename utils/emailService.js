const nodemailer = require('nodemailer');

// ==========================================
// Configurar transporter de Nodemailer
// ==========================================
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false, // true para 465, false para otros puertos
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// ==========================================
// Enviar email genérico
// ==========================================
exports.sendEmail = async (options) => {
  try {
    const message = {
      from: process.env.EMAIL_FROM,
      to: options.email,
      subject: options.subject,
      html: options.html
    };

    const info = await transporter.sendMail(message);
    console.log('✅ Email enviado:', info.messageId);
    return info;

  } catch (error) {
    console.error('❌ Error al enviar email:', error);
    throw error;
  }
};

// ==========================================
// Email de bienvenida
// ==========================================
exports.sendWelcomeEmail = async (user) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #00d9ff, #a855f7); padding: 30px; text-align: center; color: white; }
        .content { padding: 30px; background: #f4f4f4; }
        .button { display: inline-block; padding: 12px 30px; background: #00d9ff; color: white; text-decoration: none; border-radius: 5px; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎮 Bienvenido a GameVerso</h1>
        </div>
        <div class="content">
          <h2>¡Hola ${user.username}!</h2>
          <p>Gracias por unirte a la comunidad gamer más grande del mundo.</p>
          <p>Ahora puedes:</p>
          <ul>
            <li>✓ Explorar miles de juegos</li>
            <li>✓ Acceder a ofertas exclusivas</li>
            <li>✓ Recibir descuentos especiales</li>
            <li>✓ Conectar con otros gamers</li>
          </ul>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${process.env.CLIENT_URL}/shop" class="button">Explorar Tienda</a>
          </p>
        </div>
        <div class="footer">
          <p>GameVerso - Tu destino definitivo para videojuegos</p>
          <p>&copy; ${new Date().getFullYear()} GameVerso. Todos los derechos reservados.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await this.sendEmail({
    email: user.email,
    subject: '¡Bienvenido a GameVerso! 🎮',
    html
  });
};

// ==========================================
// Email de confirmación de orden
// ==========================================
exports.sendOrderConfirmationEmail = async (user, order) => {
  const itemsList = order.orderItems.map(item => `
    <tr>
      <td style="padding: 10px;">${item.title}</td>
      <td style="padding: 10px; text-align: center;">${item.quantity}</td>
      <td style="padding: 10px; text-align: right;">$${(item.finalPrice * item.quantity).toFixed(2)}</td>
    </tr>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #00d9ff, #a855f7); padding: 30px; text-align: center; color: white; }
        .content { padding: 30px; background: #f4f4f4; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; background: white; }
        th { background: #00d9ff; color: white; padding: 12px; text-align: left; }
        td { padding: 10px; border-bottom: 1px solid #ddd; }
        .total { font-size: 18px; font-weight: bold; color: #a855f7; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✅ Orden Confirmada</h1>
        </div>
        <div class="content">
          <h2>¡Gracias por tu compra, ${user.username}!</h2>
          <p>Tu orden <strong>${order.orderNumber}</strong> ha sido procesada exitosamente.</p>
          
          <h3>Detalles de la orden:</h3>
          <table>
            <thead>
              <tr>
                <th>Juego</th>
                <th style="text-align: center;">Cantidad</th>
                <th style="text-align: right;">Precio</th>
              </tr>
            </thead>
            <tbody>
              ${itemsList}
              <tr>
                <td colspan="2" style="text-align: right;"><strong>Total:</strong></td>
                <td style="text-align: right;" class="total">$${order.totalPrice.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          
          <p>Recibirás los códigos de activación en breve.</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${process.env.CLIENT_URL}/orders/${order._id}" style="display: inline-block; padding: 12px 30px; background: #00d9ff; color: white; text-decoration: none; border-radius: 5px;">Ver Orden Completa</a>
          </p>
        </div>
        <div class="footer">
          <p>GameVerso - Tu destino definitivo para videojuegos</p>
          <p>&copy; ${new Date().getFullYear()} GameVerso. Todos los derechos reservados.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await this.sendEmail({
    email: user.email,
    subject: `Orden Confirmada - ${order.orderNumber} 🎮`,
    html
  });
};

// ==========================================
// Email de recuperación de contraseña
// ==========================================
exports.sendPasswordResetEmail = async (user, resetToken) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #00d9ff, #a855f7); padding: 30px; text-align: center; color: white; }
        .content { padding: 30px; background: #f4f4f4; }
        .button { display: inline-block; padding: 12px 30px; background: #00d9ff; color: white; text-decoration: none; border-radius: 5px; }
        .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🔐 Recuperar Contraseña</h1>
        </div>
        <div class="content">
          <h2>Hola ${user.username}</h2>
          <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta.</p>
          <p>Haz clic en el botón de abajo para crear una nueva contraseña:</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" class="button">Restablecer Contraseña</a>
          </p>
          <div class="warning">
            <strong>⚠️ Importante:</strong> Este enlace expirará en 10 minutos.
          </div>
          <p>Si no solicitaste este cambio, puedes ignorar este email de forma segura.</p>
        </div>
        <div class="footer">
          <p>GameVerso - Tu destino definitivo para videojuegos</p>
          <p>&copy; ${new Date().getFullYear()} GameVerso. Todos los derechos reservados.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await this.sendEmail({
    email: user.email,
    subject: 'Recuperación de Contraseña - GameVerso 🔐',
    html
  });
};