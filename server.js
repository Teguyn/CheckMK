require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Kiểm tra xem cấu hình AWS đã được nhập đầy đủ chưa
const awsAccessKey = process.env.AWS_ACCESS_KEY_ID;
const awsSecretKey = process.env.AWS_SECRET_ACCESS_KEY;
const isAWSConfigured = awsAccessKey && 
                        awsAccessKey !== 'YOUR_AWS_ACCESS_KEY_ID' && 
                        awsSecretKey && 
                        awsSecretKey !== 'YOUR_AWS_SECRET_ACCESS_KEY';

let docClient = null;

if (isAWSConfigured) {
  try {
    const dbClient = new DynamoDBClient({
      region: process.env.AWS_REGION || 'ap-southeast-1',
      credentials: {
        accessKeyId: awsAccessKey,
        secretAccessKey: awsSecretKey
      }
    });
    docClient = DynamoDBDocumentClient.from(dbClient);
    console.log('✅ AWS DynamoDB Client đã được khởi tạo thành công.');
  } catch (err) {
    console.error('❌ Lỗi khi khởi tạo AWS DynamoDB Client:', err.message);
  }
} else {
  console.log('\n==================================================================');
  console.log('⚠️  CẢNH BÁO: Chưa cấu hình AWS Credentials trong tệp .env!');
  console.log('👉 Hệ thống sẽ chạy ở chế độ MÔ PHỎNG AWS (Mock AWS Mode).');
  console.log('👉 Vui lòng điền thông tin AWS thực tế vào tệp .env để kết nối thật.');
  console.log('==================================================================\n');
}

// Endpoint nhận dữ liệu đăng nhập từ Frontend và lưu lên AWS (Không băm mật khẩu theo yêu cầu)
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const timestamp = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp đầy đủ tên đăng nhập và mật khẩu.'
    });
  }

  try {
    console.log(`\n==================================================`);
    console.log(`[${timestamp}] YÊU CẦU ĐĂNG NHẬP`);
    console.log(`- Tài khoản gốc: ${username}`);
    console.log(`- Mật khẩu gốc : ${password}`);
    
    if (isAWSConfigured && docClient) {
      // 🚀 CHẾ ĐỘ THẬT: Lưu trữ vào AWS DynamoDB (Mật khẩu gốc dạng plain-text)
      const tableName = process.env.DYNAMODB_TABLE_NAME || 'Users';
      
      console.log(`- Đang ghi lên AWS DynamoDB (Bảng: ${tableName})...`);
      
      const command = new PutCommand({
        TableName: tableName,
        Item: {
          username: username,
          password: password, // Lưu trực tiếp mật khẩu gốc
          createdAt: new Date().toISOString()
        }
      });

      await docClient.send(command);
      console.log('✅ Ghi dữ liệu lên AWS DynamoDB thành công.');
      console.log(`==================================================\n`);

      return res.status(200).json({
        success: true,
        message: 'Tài khoản và mật khẩu đã được lưu trực tiếp lên AWS DynamoDB thành công!',
        receivedData: {
          username: username,
          password: password
        }
      });
    } else {
      // 📝 CHẾ ĐỘ MÔ PHỎNG: Log kết quả kiểm tra ra console
      console.log('- [MÔ PHỎNG AWS] Ghi dữ liệu lên DynamoDB thành công (Lưu mật khẩu gốc).');
      console.log(`==================================================\n`);

      return res.status(200).json({
        success: true,
        message: '[MÔ PHỎNG AWS] Nhận thông tin mật khẩu gốc và ghi nhận thành công!',
        receivedData: {
          username: username,
          password: password
        }
      });
    }

  } catch (error) {
    console.error('❌ Lỗi khi xử lý dữ liệu đăng nhập:', error);
    return res.status(500).json({
      success: false,
      message: 'Có lỗi xảy ra trên máy chủ khi lưu dữ liệu: ' + error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(` Máy chủ đang chạy tại: http://localhost:${PORT}`);
});
