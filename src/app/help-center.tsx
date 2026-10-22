import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';

const FAQS = [
  {
    question: '¿Cómo añado una nueva carpeta para sincronizar?',
    answer: 'Ve a la pestaña "Archivos", presiona el botón "+ Nueva carpeta" y selecciona la carpeta de Google Drive que desees. Se descargará automáticamente.'
  },
  {
    question: '¿Qué significa eliminar archivos locales?',
    answer: 'Esta acción borrará los archivos descargados en tu dispositivo para liberar espacio, pero NO los borrará de Google Drive. Tendrás que sincronizar de nuevo si quieres verlos offline.'
  },
  {
    question: '¿La aplicación funciona sin internet?',
    answer: 'Sí. Todos los archivos que se hayan descargado previamente (sincronizados) estarán disponibles para que los abras y visualices aunque no tengas conexión a internet.'
  },
  {
    question: '¿Por qué la sincronización se detuvo?',
    answer: 'Puede ser por dos motivos: perdiste la conexión a internet, o la batería de tu dispositivo bajó del 15% y no estás conectado a la corriente. Esto se hace para proteger tu dispositivo.'
  }
];

export default function HelpCenterScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const handleContactSupport = () => {
    Linking.openURL('mailto:Desarrolloapp@aura.cl');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.outline + '20' }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <CustomIcon name="arrow_back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text maxFontSizeMultiplier={1.4} style={[styles.headerTitle, { color: colors.text }]}>Centro de ayuda</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text maxFontSizeMultiplier={1.4} style={[styles.sectionTitle, { color: colors.primary }]}>Preguntas Frecuentes</Text>

        {FAQS.map((faq, index) => (
          <View key={index} style={[styles.faqCard, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.faqQuestion, { color: colors.text }]}>{faq.question}</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.faqAnswer, { color: colors.textSecondary }]}>{faq.answer}</Text>
          </View>
        ))}

        <View style={[styles.contactCard, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}>
          <CustomIcon name="support_agent" size={32} color={colors.primary} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.contactTitle, { color: colors.text }]}>¿Necesitas más ayuda?</Text>
          <Text maxFontSizeMultiplier={1.4} style={[styles.contactDesc, { color: colors.textSecondary }]}>
            Si tienes más dudas o problemas técnicos con la aplicación, por favor contáctate con nuestro equipo.
          </Text>
          <TouchableOpacity style={[styles.contactBtn, { backgroundColor: colors.primary }]} onPress={handleContactSupport}>
            <Text maxFontSizeMultiplier={1.4} style={styles.contactBtnText}>Contactar a Soporte Técnico</Text>
          </TouchableOpacity>
          <Text maxFontSizeMultiplier={1.4} style={[styles.emailText, { color: colors.primary }]}>Desarrolloapp@aura.cl</Text>
        </View>
        
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    padding: 16,
    gap: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  faqCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  faqQuestion: {
    fontSize: 16,
    fontWeight: '600',
  },
  faqAnswer: {
    fontSize: 14,
    lineHeight: 20,
  },
  contactCard: {
    marginTop: 24,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 12,
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 8,
  },
  contactDesc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 8,
  },
  contactBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  contactBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  emailText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  }
});
