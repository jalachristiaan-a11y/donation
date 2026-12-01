<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Your Verification Code</title>
</head>
<body style="margin:0; padding:0; background-color:#f4f3ef; font-family:Arial, Helvetica, sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f3ef; padding:32px 12px;">
        <tr>
            <td align="center">
                <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px; width:100%; background-color:#ffffff; border-radius:28px; overflow:hidden;">
                    <tr>
                        <td style="background-color:#0f4a3c; padding:28px 36px;">
                            <div style="font-size:22px; font-weight:bold; color:#ffffff; line-height:1.2;">ThreadShare</div>
                            <div style="font-size:11px; letter-spacing:1.5px; color:#a9d4c4; text-transform:uppercase; margin-top:4px;">
                                Clothing Network
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:40px 36px 12px 36px;">
                            <h1 style="margin:0 0 12px 0; font-size:30px; line-height:1.2; color:#1a1a1a; font-weight:bold;">
                                Verify your email
                            </h1>
                            <p style="margin:0; font-size:15px; line-height:1.6; color:#5b5b5b;">
                                Hello{{ $name ? ', ' . $name : '' }}. Use the code below to finish verifying your donor account.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td align="center" style="padding:24px 36px;">
                            <div style="display:inline-block; background-color:#f4f9f6; border:2px solid #0f4a3c; border-radius:16px; padding:18px 36px;">
                                <span aria-label="Verification code {{ $code }}" style="font-size:38px; font-weight:bold; letter-spacing:12px; color:#0f4a3c; font-family:'Courier New', Courier, monospace;">
                                    {{ $code }}
                                </span>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:0 36px 8px 36px;">
                            <p style="margin:0; font-size:14px; line-height:1.6; color:#5b5b5b; text-align:center;">
                                This code expires in <strong style="color:#1a1a1a;">10 minutes</strong>.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:20px 36px 8px 36px;">
                            <p style="margin:0; font-size:13px; line-height:1.6; color:#7a7a7a; border-top:1px solid #e6e4de; padding-top:20px;">
                                If you didn't try to create an account or sign in, you can ignore this email. Never share this code with anyone.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:20px 36px 36px 36px;">
                            <p style="margin:0; font-family:Georgia, 'Times New Roman', serif; font-style:italic; font-size:17px; line-height:1.5; color:#0f4a3c;">
                                &ldquo;Every garment shared connects donor kindness with community warmth.&rdquo;
                            </p>
                            <p style="margin:8px 0 0 0; font-size:12px; color:#7a7a7a;">Clothing shared with care</p>
                        </td>
                    </tr>
                </table>
                <p style="margin:20px 0 0 0; font-size:12px; color:#9a9a9a; text-align:center;">
                    &copy; {{ now()->year }} ThreadShare &middot; Clothing Donation Network
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
