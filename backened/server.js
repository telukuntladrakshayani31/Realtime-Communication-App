const http = require('http');
const express= require('express');
const path = require('path');
const mongoose=require('mongoose');
const cors=require('cors')
const { Server } = require('socket.io');
const DB_PATH='mongodb+srv://telukuntladrakshayani:grapes31@completecoding.wrywjko.mongodb.net/chatapp?retryWrites=true&w=majority&appName=CompleteCoding';
const app = express();
const server=http.createServer(app);
const Message=require('./models/message');
const session = require('express-session');
const MongoDBStore = require('connect-mongodb-session')(session);
const authRouter = require('./routes/authrouter');
const io=new Server(server,{
  cors:{
    origin:'*',
    methods:['GET','POST']
  }
});

app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(cors());
const store=new MongoDBStore({
  uri:DB_PATH,
  collection:'sessions'
});
app.use(session({
  secret:'your_secret_key',
  resave:false,
  saveUninitialized:true,
  store:store
}));
//view engine for login/register only
app.set('view engine','ejs');
app.set('views',path.join(__dirname,'views'));
//redirect root to /login
app.get('/',(req,res)=>{
  res.redirect('login');
});
//Auth routes
app.use(authRouter);
app.get('/api/get-user',(req,res)=>{
  const username=req.session.username;
  res.json({ username });
});
//API route for messages
app.get('/api/get-messages', async(req,res)=>{
  const messages = await Message.find().sort({timestamp:1}).limit(50);
  res.json(messages);
});
app.use(express.static(path.join(__dirname,'../frontened')));
app.use(express.static(path.join(__dirname,'public')));

io.on("connection", (socket) => {
  socket.on('new user',(username)=>{

    socket.username=username;
    socket.broadcast.emit('user joined',`${username} has joined the chat`);
    console.log(`${username} has joined the chat`);
  });
  socket.on("disconnect",()=>{
    if(socket.username){
      console.log(`${socket.username} has left the chat`);
      socket.broadcast.emit('user left',`${socket.username} has left the chat`);
    }else{
      console.log("user disconnected:",socket.id);
    }
  });
  socket.on("user-message", async(message)=>{

    const msg = new Message({
      username: message.username || socket.username,
      message: message.message,
      timestamp: new Date()
    });
    await msg.save();
    io.emit("user-message", message );
  });
  socket.on('typing', (username) => {
    socket.broadcast.emit('typing', `${username} is typing...`);
  });
});


mongoose.connect(DB_PATH)
.then(()=>{
  console.log("mongoose has connected");
  server.listen(9000, () => {
  console.log(`Server running on address http://localhost:${9000}`);
  });
});
