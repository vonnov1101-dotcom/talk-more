
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';

import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Session } from '@supabase/supabase-js';
import { supabase } from './src/lib/supabase';

const RED = '#F04463';
const MUTED = '#9B929B';
const BG = '#100B10';

const tabs = [
  { name: 'Chats', icon: '◉' },
  { name: 'Calls', icon: '⌕' },
  { name: 'Updates', icon: '◌' },
  { name: 'Games', icon: '♧' },
  { name: 'Community', icon: '◎' },
];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [splashDone, setSplashDone] = useState(false);

  const [page, setPage] = useState('Chats');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);

  const drop = useRef(new Animated.Value(-160)).current;
  const scale = useRef(new Animated.Value(0.2)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(250),
      Animated.parallel([
        Animated.spring(drop, {
          toValue: 0,
          speed: 8,
          bounciness: 12,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          speed: 8,
          bounciness: 12,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 650,
        useNativeDriver: true,
      }),
      Animated.delay(700),
    ]).start(() => setSplashDone(true));

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.warn('Session check:', error.message);
      }

      setSession(data.session);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setAuthLoading(false);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function authenticate() {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert('Missing information', 'Enter your email and password.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Password too short', 'Use at least 6 characters.');
      return;
    }

    if (authMode === 'signup' && !username.trim()) {
      Alert.alert('Username required', 'Choose a username to continue.');
      return;
    }

    setBusy(true);

    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              username: username.trim(),
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          Alert.alert('Welcome!', 'Your TALK MORE account is ready.');
        } else {
          Alert.alert(
            'Check your email',
            'Your registration was submitted. Open the confirmation link in your email, then sign in.'
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) throw error;
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Something went wrong.';

      Alert.alert('Authentication error', message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    Alert.alert(
      'Sign out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.auth.signOut();

            if (error) {
              Alert.alert('Sign out error', error.message);
            }
          },
        },
      ]
    );
  }

  if (!splashDone || authLoading) {
    return (
      <LinearGradient
        colors={['#170B13', '#09070B', '#240B18']}
        style={styles.splash}
      >
        <Animated.View
          style={[
            styles.droplet,
            {
              transform: [
                { rotate: '45deg' },
                { translateY: drop },
                { scale },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['#FFB6C5', '#F04463', '#8E1539']}
            style={styles.dropletInner}
          />
        </Animated.View>

        <Animated.View
          style={{
            opacity: logoOpacity,
            alignItems: 'center',
          }}
        >
          <Text style={styles.logo}>
            TALK<Text style={{ color: RED }}> MORE</Text>
          </Text>
          <Text style={styles.tagline}>MORE THAN MESSAGING.</Text>
        </Animated.View>
      </LinearGradient>
    );
  }

  if (!session) {
    return (
      <LinearGradient
        colors={['#170B13', '#09070B', '#210B17']}
        style={styles.background}
      >
        <StatusBar barStyle="light-content" backgroundColor={BG} />

        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <ScrollView
              contentContainerStyle={styles.authContainer}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.brandMark}>
                <Text style={{ fontSize: 35 }}>◉</Text>
              </View>

              <Text style={styles.logo}>
                TALK<Text style={{ color: RED }}> MORE</Text>
              </Text>

              <Text style={styles.tagline}>
                YOUR WORLD. YOUR PEOPLE. YOUR SPACE.
              </Text>

              <BlurView intensity={35} tint="dark" style={styles.authCard}>
                <Text style={styles.heading}>
                  {authMode === 'login'
                    ? 'Welcome back.'
                    : 'Join the conversation.'}
                </Text>

                <Text style={styles.subheading}>
                  {authMode === 'login'
                    ? 'Your people are just a tap away.'
                    : 'Create your TALK MORE account.'}
                </Text>

                {authMode === 'signup' && (
                  <TextInput
                    style={styles.input}
                    placeholder="Username"
                    placeholderTextColor={MUTED}
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                    maxLength={30}
                  />
                )}

                <TextInput
                  style={styles.input}
                  placeholder="Email address"
                  placeholderTextColor={MUTED}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor={MUTED}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    busy && { opacity: 0.7 },
                  ]}
                  onPress={authenticate}
                  disabled={busy}
                >
                  {busy ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.primaryText}>
                      {authMode === 'login'
                        ? 'SIGN IN  →'
                        : 'CREATE ACCOUNT  →'}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setAuthMode(
                      authMode === 'login' ? 'signup' : 'login'
                    );
                  }}
                  style={{ marginTop: 24 }}
                >
                  <Text style={styles.switchText}>
                    {authMode === 'login'
                      ? "New to TALK MORE? Create an account"
                      : 'Already have an account? Sign in'}
                  </Text>
                </TouchableOpacity>
              </BlurView>

              <Text style={styles.footer}>
                A NEW WAY TO STAY CONNECTED.
              </Text>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#160B12', '#0D090E', '#160B12']}
      style={styles.background}
    >
      <StatusBar barStyle="light-content" backgroundColor={BG} />

      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.smallLabel}>YOUR SOCIAL SPACE</Text>
            <Text style={styles.headerTitle}>
              Talk<Text style={{ color: RED }}>More.</Text>
            </Text>
          </View>

          <TouchableOpacity
            style={styles.avatar}
            onPress={logout}
            accessibilityLabel="Sign out"
          >
            <Text style={styles.avatarText}>
              {(session.user.email?.[0] || 'T').toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: 125,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.welcomeCard}>
            <LinearGradient
              colors={['#642039', '#28101E', '#1A1019']}
              style={styles.welcomeGradient}
            >
              <Text style={styles.smallLabel}>
                WELCOME TO YOUR SPACE
              </Text>

              <Text style={styles.welcomeTitle}>
                Let's talk more.
              </Text>

              <Text style={styles.welcomeCopy}>
                Good conversations start here. Connect with your people.
              </Text>

              <Text style={styles.welcomeSymbol}>✦</Text>
            </LinearGradient>
          </View>

          {page === 'Chats' && (
            <>
              <SectionTitle
                title="MESSAGES"
                subtitle="Your conversations live here."
              />

              <EmptyCard
                icon="◉"
                title="Your chats start here"
                copy="When you connect with someone, your conversations will appear here."
              />
            </>
          )}

          {page === 'Calls' && (
            <>
              <SectionTitle
                title="CALLS"
                subtitle="Hear from your people."
              />

              <EmptyCard
                icon="⌕"
                title="Your call history"
                copy="Your recent voice and video calls will appear here."
              />
            </>
          )}

          {page === 'Updates' && (
            <>
              <SectionTitle
                title="UPDATES"
                subtitle="See what's happening."
              />

              <EmptyCard
                icon="◌"
                title="Your updates feed"
                copy="Updates and stories from your connections will appear here."
              />
            </>
          )}

          {page === 'Games' && (
            <>
              <SectionTitle
                title="PLAY TOGETHER"
                subtitle="A little fun goes a long way."
              />

              <GameCard
                emoji="🎮"
                title="Mini Games"
                copy="Play fun games with your friends."
              />

              <GameCard
                emoji="⚡"
                title="Challenges"
                copy="Take on fun challenges together."
              />

              <GameCard
                emoji="🎯"
                title="Daily Play"
                copy="Discover something new to play."
              />
            </>
          )}

          {page === 'Community' && (
            <>
              <SectionTitle
                title="COMMUNITIES"
                subtitle="Find your people."
              />

              <EmptyCard
                icon="◎"
                title="Your communities"
                copy="Groups and communities you join will appear here."
              />
            </>
          )}

          <Text style={styles.signature}>crafted by Venny</Text>
        </ScrollView>

        <View style={styles.navPosition}>
          <BlurView intensity={75} tint="dark" style={styles.navBar}>
            {tabs.map((tab) => {
              const active = page === tab.name;

              return (
                <TouchableOpacity
                  key={tab.name}
                  onPress={() => setPage(tab.name)}
                  style={[
                    styles.navItem,
                    active && styles.navActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.navIcon,
                      active && { color: '#FF8198' },
                    ]}
                  >
                    {tab.icon}
                  </Text>

                  <Text
                    style={[
                      styles.navLabel,
                      active && { color: '#FFFFFF' },
                    ]}
                  >
                    {tab.name}
                  </Text>

                  {active && <View style={styles.activeDot} />}
                </TouchableOpacity>
              );
            })}
          </BlurView>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={{ marginTop: 30, marginBottom: 16 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionSubtitle}>{subtitle}</Text>
    </View>
  );
}

function EmptyCard({
  icon,
  title,
  copy,
}: {
  icon: string;
  title: string;
  copy: string;
}) {
  return (
    <BlurView intensity={25} tint="dark" style={styles.emptyCard}>
      <Text style={styles.emptyIcon}>{icon}</Text>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardCopy}>{copy}</Text>
    </BlurView>
  );
}

function GameCard({
  emoji,
  title,
  copy,
}: {
  emoji: string;
  title: string;
  copy: string;
}) {
  return (
    <View style={styles.gameCard}>
      <Text style={styles.gameEmoji}>{emoji}</Text>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardCopy}>{copy}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: BG,
  },

  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  droplet: {
    width: 75,
    height: 95,
    borderRadius: 50,
    overflow: 'hidden',
    marginBottom: 35,
  },

  dropletInner: {
    flex: 1,
    borderRadius: 50,
  },

  logo: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 2,
  },

  tagline: {
    color: '#BBA8B1',
    fontSize: 10,
    letterSpacing: 3,
    marginTop: 10,
    textAlign: 'center',
  },

  authContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 35,
  },

  brandMark: {
    width: 70,
    height: 70,
    borderRadius: 24,
    backgroundColor: '#411627',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#A93B5A',
  },

  authCard: {
    marginTop: 42,
    padding: 23,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: '#713248',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.035)',
  },

  heading: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
  },

  subheading: {
    color: MUTED,
    fontSize: 13,
    marginTop: 8,
    marginBottom: 25,
  },

  input: {
    height: 55,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#51303E',
    backgroundColor: 'rgba(255,255,255,0.045)',
    color: '#FFFFFF',
    paddingHorizontal: 16,
    marginBottom: 14,
    fontSize: 14,
  },

  primaryButton: {
    height: 55,
    borderRadius: 16,
    backgroundColor: '#C82E50',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },

  primaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },

  switchText: {
    color: '#FF9BAD',
    textAlign: 'center',
    fontSize: 12,
  },

  footer: {
    color: '#806D77',
    fontSize: 9,
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 35,
  },

  topBar: {
    paddingHorizontal: 21,
    paddingTop: 12,
    paddingBottom: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  smallLabel: {
    color: '#BA899A',
    fontSize: 9,
    letterSpacing: 2,
    fontWeight: '700',
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
    marginTop: 3,
  },

  avatar: {
    width: 47,
    height: 47,
    borderRadius: 17,
    backgroundColor: '#78233F',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#C65372',
  },

  avatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18,
  },

  welcomeCard: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#77334A',
  },

  welcomeGradient: {
    padding: 23,
    minHeight: 175,
    justifyContent: 'center',
  },

  welcomeTitle: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: '900',
    marginTop: 12,
  },

  welcomeCopy: {
    color: '#E2C6D1',
    fontSize: 12,
    marginTop: 8,
    maxWidth: '82%',
    lineHeight: 19,
  },

  welcomeSymbol: {
    position: 'absolute',
    right: 22,
    top: 35,
    color: '#FF9EB2',
    fontSize: 55,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  sectionSubtitle: {
    color: MUTED,
    fontSize: 12,
    marginTop: 5,
  },

  emptyCard: {
    borderRadius: 22,
    padding: 27,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#49303C',
    backgroundColor: 'rgba(255,255,255,0.035)',
    overflow: 'hidden',
  },

  emptyIcon: {
    fontSize: 34,
    color: '#FF7894',
    marginBottom: 14,
  },

  cardTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
    textAlign: 'center',
  },

  cardCopy: {
    color: MUTED,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
  },

  gameCard: {
    padding: 21,
    borderRadius: 20,
    marginBottom: 13,
    backgroundColor: 'rgba(255,255,255,0.045)',
    borderWidth: 1,
    borderColor: '#583044',
  },

  gameEmoji: {
    fontSize: 28,
    marginBottom: 12,
  },

  signature: {
    color: '#765968',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 40,
    letterSpacing: 1.5,
  },

  navPosition: {
    position: 'absolute',
    bottom: 8,
    left: 12,
    right: 12,
  },

  navBar: {
    flexDirection: 'row',
    borderRadius: 27,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,140,170,0.28)',
    backgroundColor: 'rgba(35,12,25,0.82)',
    paddingVertical: 9,
    paddingHorizontal: 3,
  },

  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 19,
  },

  navActive: {
    backgroundColor: 'rgba(197,47,83,0.25)',
  },

  navIcon: {
    color: '#A99AA2',
    fontSize: 20,
    fontWeight: '700',
  },

  navLabel: {
    color: '#A99AA2',
    fontSize: 9,
    marginTop: 4,
    fontWeight: '700',
  },

  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FF7894',
    marginTop: 4,
  },
});
