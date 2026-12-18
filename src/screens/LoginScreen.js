import { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet } from 'react-native';
import { socket } from '../socket';

export default function LoginScreen({ navigation }) {
  const [name, setName] = useState('');

  const handleLogin = () => {
    if (!name.trim()) return;
    const userId = name.toLowerCase().replace(/\s/g, '_');
    
    socket.connect();
    socket.emit('join', { userId, name });
    
    // Simpan ke navigation params
    navigation.replace('ChatList', { myId: userId, myName: name });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>ChatApp</Text>
      <TextInput
        style={styles.input}
        placeholder="Masukkan Nama Kamu"
        value={name}
        onChangeText={setName}
      />
      <Button title="Masuk" onPress={handleLogin} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  title: { fontSize: 32, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 12, borderRadius: 10, marginBottom: 15 }
});