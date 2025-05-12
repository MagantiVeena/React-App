import React, { useState, useRef, useEffect } from 'react';
import toast from 'react-hot-toast';
import Client from '../components/Client';
import Editor from '../components/Editor';
import Chat from '../components/Chat';
import { initSocket } from '../socket';
import ACTIONS from '../Actions';
import { useLocation, useNavigate, Navigate, useParams } from 'react-router-dom';

const EditorPage = () => {
    const socketRef = useRef(null);
    const getCodeFnRef = useRef(null);

    const location = useLocation();
    const { roomId } = useParams();
    const reactNavigator = useNavigate();
    const [clients, setClients] = useState([]);

    useEffect(() => {
        const init = async () => {
            socketRef.current = await initSocket();
            const socket = socketRef.current;

            socket.on('connect_error', handleErrors);
            socket.on('connect_failed', handleErrors);

            function handleErrors(e) {
                console.error('socket error', e);
                toast.error('Socket connection failed, try again later');
                reactNavigator('/');
            }

            console.log(`Joining room: ${roomId}`);
            socket.emit(ACTIONS.JOIN, {
                roomId,
                username: location.state?.username,
            });

            socket.on(ACTIONS.JOINED, ({ clients, username, socketId }) => {
                console.log(`${username} joined the room`);
                setClients((prev) => {
                    const uniqueClients = [...new Map(clients.map((c) => [c.username, c])).values()];
                    return uniqueClients;
                });
            });

            socket.on(ACTIONS.DISCONNECTED, ({ socketId, username }) => {
                console.log(`${username} disconnected`);
                setClients((prev) => prev.filter((client) => client.socketId !== socketId));
            });
        };

        init();

        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current.off('connect_error');
                socketRef.current.off('connect_failed');
                socketRef.current.off(ACTIONS.JOINED);
                socketRef.current.off(ACTIONS.DISCONNECTED);
            }
        };
    }, [roomId, location.state?.username]);

    async function copyRoomId() {
        try {
            await navigator.clipboard.writeText(roomId);
            toast.success('Room ID has been copied to your clipboard');
        } catch (err) {
            toast.error('Could not copy Room ID');
            console.error(err);
        }
    }

    function leaveRoom() {
        reactNavigator('/');
    }

    function downloadCode() {
        if (getCodeFnRef.current) {
            const code = getCodeFnRef.current();
            const blob = new Blob([code], { type: 'text/javascript' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'code.js';
            link.click();
            URL.revokeObjectURL(url);
        }
    }

    if (!location.state) {
        return <Navigate to="/" />;
    }

    return (
        <div className="mainWrap">
            {/* Left Sidebar */}
            <div className="aside">
                <div className="asideInner">
                    <div className="logo">
                        <img
                            className="logoImage"
                            src="/ChatGPT Image Apr 26, 2025, 10_45_56 AM.png"
                            alt="logo"
                        />
                    </div>
                    <h3>Connected</h3>
                    <div className="clientsList">
                        {clients.map((client) => (
                            <Client key={client.socketId} username={client.username} />
                        ))}
                    </div>
                </div>

                <div className="asideButtons">
                    <button className="btn copyBtn" onClick={copyRoomId}>
                        Copy ROOM ID
                    </button>
                    <button className="btn leaveBtn" onClick={leaveRoom}>
                        Leave
                    </button>
                    <button className="btn downloadBtn" onClick={downloadCode}>
                        Download Code
                    </button>
                </div>
            </div>

            {/* Center Editor */}
            <div className="editorWrap">
                <Editor
                    socketRef={socketRef}
                    roomId={roomId}
                    onCodeChange={() => {}}
                    editorReady={(getCodeFn) => {
                        getCodeFnRef.current = getCodeFn;
                    }}
                />
            </div>

            {/* Right Chat Box */}
            <div className="chatContainer">
                <Chat
                    socketRef={socketRef}
                    roomId={roomId}
                    username={location.state?.username}
                />
            </div>
        </div>
    );
};

export default EditorPage;
