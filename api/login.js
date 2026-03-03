const axios = require('axios');

module.exports = async (req, res) => {
    // 1. 处理跨域 (CORS)，确保 Cocos 2.4.3 能调通
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // 2. 获取前端传来的 Auth Code
    const { code } = req.query;
    if (!code) {
        return res.status(400).json({ error: 'Missing code' });
    }

    try {
        // 3. 换取 Access Token
        // 请在此处替换你的 TikTok App 凭证
        const tokenRes = await axios.post('https://open.tiktokapis.com/v2/oauth/token/', 
            new URLSearchParams({
                client_key: '你的_CLIENT_KEY',
                client_secret: '你的_CLIENT_SECRET',
                code: code,
                grant_type: 'authorization_code',
                redirect_uri: '你的_VERCEL_APP_URL/api/login' // 部署后的完整地址
            }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
        );

        const accessToken = tokenRes.data.access_token;

        // 4. 获取用户信息（头像和名字）
        const userRes = await axios.get('https://open.tiktokapis.com/v2/user/info/?fields=display_name,avatar_url', {
            headers: { 'Authorization': `Bearer ${accessToken}` }
        });

        // 5. 返回给 Cocos 客户端
        res.status(200).json(userRes.data.data.user);

    } catch (error) {
        console.error('TikTok Auth Error:', error.response ? error.response.data : error.message);
        res.status(500).json({ error: 'Authentication failed' });
    }
};