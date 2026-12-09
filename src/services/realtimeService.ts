import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

export function subscribeToOperationalUpdates(recipientId: string, onUpdate: () => void): (() => void) | undefined {
  if (!supabase) return undefined
  const client = supabase
  const channel: RealtimeChannel = supabase
    .channel(`orion-recipient-${recipientId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${recipientId}` }, onUpdate)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'transport_operations' }, onUpdate)
    .subscribe()

  return () => { void client.removeChannel(channel) }
}
