import { useEffect, useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { socket } from '../socket';

export default function ChatRoomScreen({ route }) {
  const { myId, myName, otherUserName, roomId } = route.params;
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typingUser, setTypingUser] = useState('');
  const flatListRef = useRef();

  useEffect(() => {
    socket.emit('join_room', roomId);

    socket.on('chat_history', (history) => setMessages(history));
    socket.on('receive_message', (msg) => {
      setMessages(prev => [...prev, msg]);
    });
    socket.on('user_typing', ({ name }) => setTypingUser(`${name} sedang mengetik...`));
    socket.on('user_stop_typing', () => setTypingUser(''));

    return () => {
      socket.off('chat_history');
      socket.off('receive_message');
      socket.off('user_typing');
      socket.off('user_stop_typing');
    };
  }, []);

  const sendMessage = () => {
    if (!text.trim()) return;
    socket.emit('send_message', {
      roomId,
      senderId: myId,
      senderName: myName,
      text: text.trim(),
    });
    setText('');
    socket.emit('stop_typing', { roomId });
  };

  const handleTyping = (val) => {
    setText(val);
    socket.emit('typing', { roomId, name: myName });
  };

  const renderItem = ({ item }) => {
    const isMe = item.senderId === myId;
    return (
      <View style={[styles.bubble, isMe ? styles.myBubble : styles.otherBubble]}>
        {!isMe && <Text style={styles.sender}>{item.senderName}</Text>}
        <Text style={{ color: isMe ? '#fff' : '#000' }}>{item.text}</Text>
        <Text style={[styles.time, { color: isMe ? '#e0e0e0' : '#888' }]}>
          {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ padding: 12 }}
      />
      {typingUser ? <Text style={styles.typing}>{typingUser}</Text> : null}
      <View style={styles.inputRow}>
        <TextInput style={styles.input} value={text} onChangeText={handleTyping} placeholder="Ketik pesan..." />
        <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Kirim</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f0f0' },
  bubble: { maxWidth: '75%', padding: 10, borderRadius: 12, marginVertical: 4 },
  myBubble: { backgroundColor: '#007AFF', alignSelf: 'flex-end' },
  otherBubble: { backgroundColor: '#fff', alignSelf: 'flex-start' },
  sender: { fontSize: 11, fontWeight: 'bold', color: '#007AFF', marginBottom: 2 },
  time: { fontSize: 10, textAlign: 'right', marginTop: 4 },
  typing: { paddingHorizontal: 14, paddingBottom: 4, fontStyle: 'italic', color: '#888' },
  inputRow: { flexDirection: 'row', padding: 10, backgroundColor: '#fff', alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8 },
  sendBtn: { backgroundColor: '#007AFF', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 }
});