import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const API_URL = 'https://dummyjson.com/posts';
const PAGE_SIZE = 20;

const App = () => {
  const [posts, setPosts] = useState([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [paginationError, setPaginationError] = useState('');
  const [postId, setPostId] = useState('');
  const [searchMode, setSearchMode] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState('');
  const [formError, setFormError] = useState('');
  const loadingMoreRef = useRef(false);

  const fetchFirstPage = useCallback(async () => {
    try {
      setError('');
      const response = await fetch(`${API_URL}?limit=${PAGE_SIZE}&skip=0`);

      if (!response.ok) {
        throw new Error('Failed to fetch posts.');
      }

      const data = await response.json();
      if (!Array.isArray(data.posts)) {
        throw new Error('The posts response was invalid.');
      }

      setPosts(data.posts);
      setTotal(data.total);
      setSkip(data.posts.length);
      setSearchMode(false);
    } catch (err) {
      setError('Unable to load posts. Please check your internet connection and try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchFirstPage();
  }, [fetchFirstPage]);

  const loadMorePosts = useCallback(async () => {
    if (loading || loadingMoreRef.current || refreshing || searchMode || skip >= total) {
      return;
    }

    loadingMoreRef.current = true;
    setLoadingMore(true);
    setPaginationError('');
    try {
      const response = await fetch(`${API_URL}?limit=${PAGE_SIZE}&skip=${skip}`);
      if (!response.ok) {
        throw new Error('Failed to fetch more posts.');
      }

      const data = await response.json();
      if (!Array.isArray(data.posts)) {
        throw new Error('The posts response was invalid.');
      }

      setPosts((currentPosts) => {
        const existingIds = new Set(currentPosts.map((post) => post.id));
        return [...currentPosts, ...data.posts.filter((post) => !existingIds.has(post.id))];
      });
      setTotal(data.total);
      setSkip((currentSkip) => currentSkip + data.posts.length);
    } catch (err) {
      setPaginationError('Could not load more posts.');
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [loading, loadingMore, refreshing, searchMode, skip, total]);

  const searchPost = async () => {
    const id = postId.trim();
    if (!/^\d+$/.test(id) || Number(id) < 1) {
      setSearchError('Enter a valid post ID.');
      return;
    }

    setSearching(true);
    setSearchError('');
    try {
      const response = await fetch(`${API_URL}/${id}`);
      if (!response.ok) {
        throw new Error('Post not found.');
      }

      const post = await response.json();
      setPosts([post]);
      setSearchMode(true);
    } catch (err) {
      setSearchError('Could not find that post. Check the ID and try again.');
    } finally {
      setSearching(false);
    }
  };

  const showAllPosts = () => {
    setSearchMode(false);
    setPostId('');
    setSearchError('');
    setRefreshing(true);
    fetchFirstPage();
  };

  const addPost = async () => {
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) {
      setFormError('Enter both a title and post text.');
      setFormMessage('');
      return;
    }

    setSubmitting(true);
    setFormError('');
    setFormMessage('');
    try {
      const response = await fetch(`${API_URL}/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: cleanTitle, body: cleanBody, userId: 1 }),
      });
      if (!response.ok) {
        throw new Error('Failed to create post.');
      }

      const newPost = await response.json();
      if (searchMode) {
        setPostId('');
        setRefreshing(true);
        await fetchFirstPage();
      }
      setPosts((currentPosts) => [newPost, ...currentPosts.filter((post) => post.id !== newPost.id)]);
      setSearchMode(false);
      setFormMessage('Post added. This demo API does not permanently save new posts.');
      setTitle('');
      setBody('');
    } catch (err) {
      setFormError('Unable to add the post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderPost = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.postNumber}>POST #{item.id}</Text>
      <Text style={styles.postTitle}>{item.title}</Text>
      <Text style={styles.postBody}>{item.body}</Text>
    </View>
  );

  const renderListHeader = () => (
    <View>
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Search post by ID</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={[styles.input, styles.searchInput]}
            value={postId}
            onChangeText={setPostId}
            placeholder="Enter post ID"
            keyboardType="number-pad"
            returnKeyType="search"
            onSubmitEditing={searchPost}
          />
          <TouchableOpacity
            style={[styles.actionButton, searching && styles.disabledButton]}
            onPress={searchPost}
            disabled={searching}
          >
            <Text style={styles.actionButtonText}>{searching ? 'Searching...' : 'Search'}</Text>
          </TouchableOpacity>
        </View>
        {searchError ? <Text style={styles.errorText}>{searchError}</Text> : null}
        {searchMode ? (
          <TouchableOpacity onPress={showAllPosts} style={styles.textButton}>
            <Text style={styles.textButtonText}>Show all posts</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Add a new post</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="Post title"
          maxLength={120}
        />
        <TextInput
          style={[styles.input, styles.bodyInput]}
          value={body}
          onChangeText={setBody}
          placeholder="Write your post..."
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          style={[styles.actionButton, styles.addButton, submitting && styles.disabledButton]}
          onPress={addPost}
          disabled={submitting}
        >
          <Text style={styles.actionButtonText}>{submitting ? 'Posting...' : 'Add Post'}</Text>
        </TouchableOpacity>
        {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
        {formMessage ? <Text style={styles.successText}>{formMessage}</Text> : null}
      </View>

      <Text style={styles.sectionTitle}>
        {searchMode ? 'Search result' : `Posts (${posts.length} of ${total})`}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#173B32" barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>API Posts</Text>
        <Text style={styles.headerSubtitle}>React Native - Module 2</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#247A55" />
          <Text style={styles.loadingText}>Loading posts...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              setLoading(true);
              fetchFirstPage();
            }}
          >
            <Text style={styles.actionButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderPost}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={renderListHeader}
          ListFooterComponent={
            loadingMore || paginationError ? (
              <View style={styles.footer}>
                {loadingMore ? <ActivityIndicator color="#247A55" /> : null}
                {paginationError ? (
                  <>
                    <Text style={styles.errorText}>{paginationError}</Text>
                    <TouchableOpacity onPress={loadMorePosts} style={styles.textButton}>
                      <Text style={styles.textButtonText}>Try loading more</Text>
                    </TouchableOpacity>
                  </>
                ) : null}
              </View>
            ) : null
          }
          onEndReached={loadMorePosts}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setSearchMode(false);
                setPostId('');
                setRefreshing(true);
                fetchFirstPage();
              }}
              colors={['#247A55']}
            />
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6F4',
  },
  header: {
    backgroundColor: '#173B32',
    padding: 25,
    paddingTop: 45,
    paddingBottom: 25,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#C8DDD2',
    marginTop: 5,
  },
  listContent: {
    padding: 16,
    paddingBottom: 30,
  },
  section: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    marginBottom: 14,
    borderRadius: 12,
    elevation: 2,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#173B32',
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D5DED8',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#173B32',
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    marginBottom: 0,
    marginRight: 8,
  },
  bodyInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  actionButton: {
    backgroundColor: '#247A55',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    alignSelf: 'flex-start',
  },
  disabledButton: {
    opacity: 0.6,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  textButton: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingVertical: 4,
  },
  textButtonText: {
    color: '#247A55',
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#173B32',
    marginBottom: 15,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    marginBottom: 14,
    borderRadius: 12,
    borderLeftWidth: 5,
    borderLeftColor: '#247A55',
    elevation: 3,
  },
  postNumber: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#247A55',
    marginBottom: 8,
  },
  postTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#173B32',
    textTransform: 'capitalize',
    marginBottom: 8,
  },
  postBody: {
    fontSize: 14,
    color: '#606B65',
    lineHeight: 22,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  footer: {
    alignItems: 'center',
    padding: 16,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: '#173B32',
  },
  errorText: {
    fontSize: 14,
    color: '#D32F2F',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 10,
  },
  successText: {
    fontSize: 13,
    color: '#247A55',
    marginTop: 10,
  },
});

export default App;
