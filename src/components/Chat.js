import React, { useState, useEffect, useRef } from "react";
import ACTIONS from "../Actions";

const Chat = ({ socketRef, roomId, username }) => {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const messageEndRef = useRef(null);

  useEffect(() => {
    if (socketRef.current) {
      // Ensure user joins the room on connection
      socketRef.current.emit(ACTIONS.JOIN, { roomId, username });

      // Listen for incoming messages from the server
      socketRef.current.on(ACTIONS.MESSAGE, ({ username, message }) => {
        console.log(`Received message: "${message}" from ${username}`);
        setMessages((prev) => [...prev, { username, message }]);
      });
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.off(ACTIONS.MESSAGE); // Clean up listener
      }
    };
  }, [socketRef, roomId, username]);

  // Handle sending message
  const handleSendMessage = () => {
    if (message.trim() !== "") {
      console.log(`Sending message: "${message}"`);
      socketRef.current.emit(ACTIONS.MESSAGE, { roomId, username, message });
      setMessages((prev) => [...prev, { username: "You", message }]);
      setMessage('');
    }
  };

  // Scroll to the bottom when a new message is added
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="chatContainer">
      <div className="chatMessages">
        {messages.map((msg, idx) => (
          <div key={idx} className="chatMessage">
            <strong>{msg.username}:</strong> {msg.message}
          </div>
        ))}
        <div ref={messageEndRef} />
      </div>
      <div className="chatInput">
        <input
          type="text"
          placeholder="Type a message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
        />
        <button onClick={handleSendMessage}>Send</button>
      </div>
    </div>
  );
};

export default Chat;