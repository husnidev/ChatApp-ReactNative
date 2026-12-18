import { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, TextInput } from 'react-native';
import { socket, SOCKET_URL } from '../socket';

export default function ChatListScreen({ route, navigation }) {
  const { myId, myName } = route.params;
  const [allUsers, setAllUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [lastMessages, setLastMessages] = useState({}); // { userId: { text, time } }

  // Bikin Room ID yang konsisten, misal husni_budi = budi_husni
  const getRoomId = (otherId) => {
    return [myId, otherId].sort().join('_');
  };

  // 1. Ambil list user dari API MySQL
  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch(`${SOCKET_URL}/api/users`);
      const data = await res.json();
      // Jangan tampilkan diri sendiri
      const filtered = data.filter(u => u.id !== myId);
      setAllUsers(filtered);
    } catch (e) {
      console.log('Fetch users error:', e.message);
    }
  }, [myId]);

  useEffect(() => {
    fetchUsers();

    // 2. Dengerin siapa yang online
    socket.on('online_users', (users) => {
      setOnlineUsers(users);
    });

    // 3. Dengerin pesan baru buat update preview di list
    // Kita join ke semua room kita biar bisa dapet preview
    // Cara simpel: join ke room masing-masing user setelah fetch
    socket.on('receive_message', (msg) => {
      setLastMessages(prev => ({
        ...prev,
        [msg.senderId === myId ? msg.roomId : msg.senderId]: {
          text: msg.text,
          time: msg.createdAt,
          isMe: msg.senderId === myId
        }
      }));
      // Refresh list kalau ada user baru
      fetchUsers();
    });

    return () => {
      socket.off('online_users');
      socket.off('receive_message');
    };
  }, [fetchUsers, myId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  };

  const isOnline = (userId) => {
    return onlineUsers.some(u => u.userId === userId);
  };

  const openChat = (otherUser) => {
    const roomId = getRoomId(otherUser.id);
    navigation.navigate('ChatRoom', {
      myId,
      myName,
      otherUserId: otherUser.id,
      otherUserName: otherUser.name,
      roomId,
    });
  };

  // Filter pencarian
  const filteredUsers = allUsers.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase())
  );

  const renderItem = ({ item }) => {
    const online = isOnline(item.id);
    const last = lastMessages[item.id];

    return (
      <TouchableOpacity style={styles.item} onPress={() => openChat(item)}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
          </View>
          {online && <View style={styles.onlineDot} />}
        </View>

        <View style={styles.info}>
          <View style={styles.row}>
            <Text style={styles.name}>{item.name}</Text>
            {last && (
              <Text style={styles.time}>
                {new Date(last.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            )}
          </View>
          <View style={styles.row}>
            <Text style={styles.lastMsg} numberOfLines={1}>
              {last ? `${last.isMe ? 'Kamu: ' : ''}${last.text}` : (online ? 'Online - Tap untuk chat' : 'Tap untuk chat')}
            </Text>
            {online && <Text style={styles.onlineText}>● Online</Text>}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.hello}>Halo, {myName} 👋</Text>
        <Text style={styles.sub}>{onlineUsers.length} user online</Text>
        <TextInput
          style={styles.search}
          placeholder="Cari kontak..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filteredUsers}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Belum ada user lain.</Text>
            <Text style={styles.emptySub}>Buka app di HP kedua dan login dengan nama lain, lalu tarik ke bawah untuk refresh.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { padding: 16, paddingBottom: 8, backgroundColor: '#f8f8f8', borderBottomWidth: 1, borderBottomColor: '#eee' },
  hello: { fontSize: 20, fontWeight: 'bold' },
  sub: { color: '#666', marginTop: 2, marginBottom: 10 },
  search: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  item: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  avatarWrap: { position: 'relative', marginRight: 12 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#007AFF', justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 14, height: 14, borderRadius: 7, backgroundColor: '#34C759', borderWidth: 2, borderColor: '#fff' },
  info: { flex: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '600' },
  time: { fontSize: 12, color: '#888' },
  lastMsg: { fontSize: 14, color: '#666', flex: 1, marginTop: 2 },
  onlineText: { fontSize: 11, color: '#34C759', fontWeight: 'bold', marginLeft: 8 },
  empty: { padding: 30, alignItems: 'center' },
  emptyText: { fontSize: 16, fontWeight: 'bold' },
  emptySub: { textAlign: 'center', color: '#888', marginTop: 8, lineHeight: 20 }
});