/**
 * HTML templates used by the mailing service.
 * Pure functions: they only build a string out of their arguments.
 */
export const buildActivationEmail = (activationLink: string): string =>
    `<!DOCTYPE html>
<html>

<head>
  <style type="text/css">
    body {
      background-color: white;
      margin: 0;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }

    .container {
      background-color: antiquewhite;
      border-radius: 10px;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
      padding: 30px;
      max-width: 400px;
      width: 100%;
      text-align: center;
    }

    h1 {
      margin-top: 0;
    }

    img.logo {
      width: 100px;
    }

    p.view-website {
      text-align: right;
      margin: 0;
    }

    table {
      text-align: center;
      width: 100%;
      background-color: aliceblue;
    }

    .email-header {
      background-color: #630E2B;
      height: 100px;
      font-size: 50px;
      color: #fff;
    }

    .email-header img {
      width: 50px;
      height: 50px;
    }

    h1.email-title {
      padding-top: 25px;
      color: #630E2B;
    }

    a.verify-email-btn {
      margin: 10px 0px 30px 0px;
      border-radius: 4px;
      padding: 10px 20px;
      font-size: 20px;

      border: 0;
      color: #fff;
      background-color: #630E2B;
      text-decoration: none;
    }

    .social-icons {
      margin-top: 20px;
    }

    .social-icons img {
      width: 50px;
      height: 50px;
      border-radius: 50%;
      padding: 10px 9px;
      color: #fff;
    }

    h3.stay-in-touch {
      margin-top: 10px;
      color: #000;
    }

    .email-brand {
      font-size: 30px;
      font-weight: 700;
      letter-spacing: 3px;
      color: #fff;
      line-height: 100px;
    }

    p.email-footer {
      margin: 0;
      padding: 12px 0;
      font-size: 12px;
      color: #6b6b6b;
    }
  </style>
</head>

<body>
  <div class="container">
    <table border="0" width="100%">
      <tr>
        <td>
          <h1>
            
          </h1>
        </td>
      </tr>
    </table>
    <table border="0" cellpadding="0" cellspacing="0">
      <tr>
        <td class="email-header">
          <span class="email-brand">Glow</span>
        </td>
      </tr>
      <tr>
        <td>
          <h1 class="email-title">Email Confirmation</h1>
        </td>
      </tr>
      <tr>
        <td>
          <p style="padding: 0px 100px;"></p>
        </td>
      </tr>
      <tr>
        <td>
          <a href="${activationLink}" class="verify-email-btn">Verify Email Address</a>
        </td>
      </tr>
    </table>
    <table border="0" width="100%" style="border-radius: 5px; text-align: center;">
      <tr>
        <td>
          <h3 class="stay-in-touch">Stay in touch</h3>
        </td>
      </tr>
      <tr>
        <td>
          <p class="email-footer">Glow &middot; This message was sent automatically.</p>
        </td>
      </tr>
    </table>
  </div>
</body>

</html>
 
                

                
                `;
export const buildForgetPasswordEmail = (code: string): string =>
    `<!DOCTYPE html>
<html>

<head>
  <style type="text/css">
    body {
      background-color: white;
      margin: 0;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }

    .container {
      background-color: antiquewhite;
      border-radius: 10px;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
      padding: 30px;
      max-width: 400px;
      width: 100%;
      text-align: center;
    }

    h1 {
      margin-top: 0;
    }

    img.logo {
      width: 100px;
    }

    p.view-website {
      text-align: right;
      margin: 0;
    }

    table {
      text-align: center;
      width: 100%;
      background-color: aliceblue;
    }

    .email-header {
      background-color: #630E2B;
      height: 100px;
      font-size: 50px;
      color: #fff;
    }

    .email-header img {
      width: 50px;
      height: 50px;
    }

    h1.email-title {
      padding-top: 25px;
      color: #630E2B;
    }

    a.verify-email-btn {
      margin: 10px 0px 30px 0px;
      border-radius: 4px;
      padding: 10px 20px;
      font-size: 20px;

      border: 0;
      color: #fff;
      background-color: #630E2B;
      text-decoration: none;
    }

    .social-icons {
      margin-top: 20px;
    }

    .social-icons img {
      width: 50px;
      height: 50px;
      border-radius: 50%;
      padding: 10px 9px;
      color: #fff;
    }

    h3.stay-in-touch {
      margin-top: 10px;
      color: #000;
    }

    .email-brand {
      font-size: 30px;
      font-weight: 700;
      letter-spacing: 3px;
      color: #fff;
      line-height: 100px;
    }

    p.email-footer {
      margin: 0;
      padding: 12px 0;
      font-size: 12px;
      color: #6b6b6b;
    }
  </style>
</head>

<body>
  <div class="container">
    <table border="0" width="100%">
      <tr>
        <td>
          <h1>
            
          </h1>
        </td>
      </tr>
    </table>
    <table border="0" cellpadding="0" cellspacing="0">
      <tr>
        <td class="email-header">
          <span class="email-brand">Glow</span>
        </td>
      </tr>
      <tr>
        <td>
          <h1 class="email-title">Reset password</h1>
        </td>
      </tr>
      <tr>
        <td>
          <p style="padding: 0px 100px;"></p>
        </td>
      </tr>
      <tr>
        <td>
          <a  class="verify-email-btn">${code}</a>
        </td>
      </tr>
    </table>
    <table border="0" width="100%" style="border-radius: 5px; text-align: center;">
      <tr>


        <td>
          <h3 class="stay-in-touch">Copy the code</h3>
        </td>
      </tr>
      <tr>
        <td>
          <p class="email-footer">Glow &middot; This message was sent automatically.</p>
        </td>
      </tr>
    </table>
  </div>
</body>

</html>
 
                

                
                `;
