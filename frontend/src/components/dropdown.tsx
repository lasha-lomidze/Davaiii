import { Ionicons } from '@expo/vector-icons';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type HostInstance, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { E, Font, Glow, isWeb, Radius } from '@/constants/electric';

export type DropdownOption<T> = { value: T; label: string; hint?: string };

/**
 * Anchored dropdown menu.
 * - Web: rendered inline under the trigger (no overlay), so the page keeps scrolling
 *   and the menu moves with it. Closes on outside click or Escape.
 * - Native: rendered in a Modal anchored to the trigger.
 */
export function Dropdown<T>({
  options,
  value,
  onSelect,
  title,
  width = 260,
  children,
}: {
  options: DropdownOption<T>[];
  value: T;
  onSelect: (value: T) => void;
  title?: string;
  width?: number;
  children: (open: boolean) => ReactNode;
}) {
  const wrap = useRef<HostInstance>(null);
  const anchor = useRef<HostInstance>(null);
  const { width: winW, height: winH } = useWindowDimensions();
  const [openWeb, setOpenWeb] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; maxHeight: number } | null>(null);
  const isOpen = isWeb ? openWeb : !!pos;

  // Web: close on any pointer press outside the dropdown, or on Escape.
  useEffect(() => {
    if (!isWeb || !openWeb) return;
    const node = wrap.current as unknown as HTMLElement | null;
    const onPointer = (e: PointerEvent) => {
      if (node && !node.contains(e.target as Node)) setOpenWeb(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenWeb(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [openWeb]);

  const toggle = () => {
    if (isWeb) {
      setOpenWeb((o) => !o);
      return;
    }
    anchor.current?.measureInWindow((x, y, _w, h) => {
      const left = Math.max(8, Math.min(x, winW - width - 8));
      const top = y + h + 8;
      setPos({ left, top, maxHeight: Math.max(200, winH - top - 16) });
    });
  };
  const close = () => (isWeb ? setOpenWeb(false) : setPos(null));

  const menu = (style: object) => (
    <View style={[styles.menu, { width }, style]}>
      {title && <Text style={styles.title}>{title}</Text>}
      <ScrollView>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.label}
              onPress={() => {
                onSelect(o.value);
                close();
              }}
              style={(state) => [
                styles.item,
                (state as { hovered?: boolean }).hovered && styles.itemHover,
                selected && styles.itemSelected,
              ]}>
              <Text style={[styles.label, selected && { color: E.coralInk }]} numberOfLines={1}>
                {o.label}
              </Text>
              {o.hint && <Text style={styles.hint}>{o.hint}</Text>}
              <View style={styles.check}>
                {selected && <Ionicons name="checkmark" size={16} color={E.coralInk} />}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View ref={wrap} style={[styles.wrap, isOpen && styles.wrapOpen]}>
      <Pressable
        ref={anchor}
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}>
        {children(isOpen)}
      </Pressable>

      {isWeb
        ? openWeb && menu(styles.menuInline)
        : (
            <Modal visible={!!pos} transparent animationType="fade" onRequestClose={close}>
              <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close menu" />
              {pos && menu({ left: pos.left, top: pos.top, maxHeight: pos.maxHeight })}
            </Modal>
          )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative' },
  wrapOpen: { zIndex: 100 },
  menuInline: { top: '100%', left: 0, marginTop: 8, maxHeight: 360 },
  menu: {
    position: 'absolute',
    backgroundColor: E.card,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: E.line,
    boxShadow: Glow.cardHover,
    padding: 6,
  },
  title: {
    fontFamily: Font.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: E.inkFaint,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 10,
  },
  itemHover: { backgroundColor: E.inkTint },
  itemSelected: { backgroundColor: E.coralSoft },
  label: { flex: 1, fontFamily: Font.bodySemi, fontSize: 14, color: E.ink },
  hint: { fontFamily: Font.body, fontSize: 12, color: E.inkFaint },
  check: { width: 16, alignItems: 'center' },
});
