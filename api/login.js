const axios = require('axios');

module.exports = async (req, res) => {
    // 1. 允许跨域 (CORS) - 确保 Cocos Creator 能调通
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // 2. 获取 Cocos 传来的 Auth Code
    const { code } = req.query;
    if (!code) {
        return res.status(400).json({ error: 'Missing auth code' });
    }

    try {
        // 3. 换取 Access Token
        // 注意：这里的 redirect_uri 必须和你 TikTok 后台配置的一模一样
        const tokenRes = await axios.post('https://open.tiktokapis.com/v2/oauth/token/', 
            new URLSearchParams({
                client_key: process.env.CLIENT_KEY,
                client_secret: process.env.CLIENT_SECRET,
                code: code,
                grant_type: 'authorization_code',
                redirect_uri: 'https://tktest-mu.vercel.app/api/login' // 👈 确保这里是你的 Vercel 完整地址
            }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
        );

        const accessToken = tokenRes.data.access_token;

        if (!accessToken) {
            throw new Error('Failed to obtain access token');
        }

        // 4. 获取用户信息 (头像和名字)
        // 字段说明：display_name 是昵称，avatar_url 是头像地址
        const userRes = await axios.get('https://open.tiktokapis.com/v2/user/info/?fields=display_name,avatar_url', {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        // 5. 返回给 Cocos 客户端
        // 我们只返回核心数据，减少前端处理压力
        const userData = userRes.data.data.user;
        res.status(200).json({
            display_name: userData.display_name || "TikTok User",
            avatar_url: userData.avatar_url || ""
        });

    } catch (error) {
        console.error('TikTok Auth Error:', error.response ? error.response.data : error.message);
        res.status(500).json({ 
            error: 'Authentication failed',
            details: error.response ? error.response.data : error.message 
        });
    }
};