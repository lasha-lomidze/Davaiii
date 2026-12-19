import { Ionicons } from '@expo/vector-icons';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type HostInstance, Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Portal } from '@/components/portal';
import { E, Font, Glow, isWeb, Radius } from '@/constants/electric';
import { Pressable, Text } from '@/i18n/ui';

export type DropdownOption<T> = { value: T; label: string; hint?: string };

/** Where the web menu sits, in viewport coordinates (it is `position: fixed`). */
type WebPos = { left: number; top?: number; bottom?: number; maxHeight: number; width: number };

const MENU_MAX = 360;

/** Below the trigger if there is room, otherwise above; never off-screen. */
function placeMenu(node: HTMLElement, minWidth: number): WebPos | null {
  const r = node.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (r.bottom < 0 || r.top > vh) return null; // trigger scrolled out of view: close
  const width = Math.min(Math.max(minWidth, r.width), vw - 16);
  const left = Math.max(8, Math.min(r.left, vw - width - 8));
  const below = vh - r.bottom - 16;
  const above = r.top - 16;
  if (below >= Math.min(MENU_MAX, 220) || below >= above) {
    return { left, top: r.bottom + 8, maxHeight: Math.max(120, Math.min(MENU_MAX, below - 8)), width };
  }
  return { left, bottom: vh - r.top + 8, maxHeight: Math.max(120, Math.min(MENU_MAX, above - 8)), width };
}

/**
 * Anchored dropdown menu.
 * - Web: rendered in a portal on <body> with fixed positioning, so no parent can clip it or
 *   paint over it. The page keeps scrolling and the menu follows its trigger; it flips above
 *   the trigger when there is no room below. Closes on outside click, Escape, or selection.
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
  const menuRef = useRef<HostInstance>(null);
  const anchor = useRef<HostInstance>(null);
  const { width: winW, height: winH } = useWindowDimensions();
  const [webPos, setWebPos] = useState<WebPos | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; maxHeight: number } | null>(null);
  const isOpen = isWeb ? !!webPos : !!pos;

  // Web: follow the trigger on scroll/resize; close on outside press or Escape.
  useEffect(() => {
    if (!isWeb || !webPos) return;
    const node = wrap.current as unknown as HTMLElement | null;
    const menuNode = menuRef.current as unknown as HTMLElement | null;
    if (!node) return;
    let frame = 0;
    const follow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setWebPos(placeMenu(node, width)));
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!node.contains(t) && !menuNode?.contains(t)) setWebPos(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWebPos(null);
    };
    window.addEventListener('scroll', follow, true); // capture: any scrolling ancestor
    window.addEventListener('resize', follow);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', follow, true);
      window.removeEventListener('resize', follow);
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [webPos, width]);

  const toggle = () => {
    if (isWeb) {
      const node = wrap.current as unknown as HTMLElement | null;
      setWebPos((p) => (p || !node ? null : placeMenu(node, width)));
      return;
    }
    anchor.current?.measureInWindow((x, y, _w, h) => {
      const left = Math.max(8, Math.min(x, winW - width - 8));
      const top = y + h + 8;
      setPos({ left, top, maxHeight: Math.max(200, winH - top - 16) });
    });
  };
  const close = () => (isWeb ? setWebPos(null) : setPos(null));

  const items = (
    <>
      {title && <Text style={styles.title}>{title}</Text>}
      <ScrollView style={{ flexShrink: 1 }}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.label}
              onPress={() => {
                onSelect(o.value);
                close();
              }}
              accessibilityRole="menuitem"
              accessibilityState={{ selected }}
              style={(state) => [
                styles.item,
                (state as { hovered?: boolean }).hovered && styles.itemHover,
                selected && styles.itemSelected,
              ]}>
              <Text style={[styles.label, selected && { color: E.coralInk }]} numberOfLines={1}>
                {o.label}
              </Text>
              {o.hint && <Text style={styles.hint}>{o.hint}</Text>}
              <View style={styles.check}>{selected && <Ionicons name="checkmark" size={16} color={E.coralInk} />}</View>
            </Pressable>
          );
        })}
      </ScrollView>
    </>
  );

  return (
    <View ref={wrap}>
      <Pressable ref={anchor} onPress={toggle} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}>
        {children(isOpen)}
      </Pressable>

      {isWeb ? (
        webPos && (
          <Portal>
            <View
              ref={menuRef}
              accessibilityRole="menu"
              style={[
                styles.menu,
                styles.menuFixed,
                {
                  left: webPos.left,
                  width: webPos.width,
                  maxHeight: webPos.maxHeight,
                  ...(webPos.top !== undefined ? { top: webPos.top } : { bottom: webPos.bottom }),
                },
              ]}>
              {items}
            </View>
          </Portal>
        )
      ) : (
        <Modal visible={!!pos} transparent animationType="fade" onRequestClose={close}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close menu" />
          {pos && (
            <View style={[styles.menu, { width, left: pos.left, top: pos.top, maxHeight: pos.maxHeight }]}>
              {items}
            </View>
          )}
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  menuFixed: { position: 'fixed' as 'absolute', zIndex: 10000 }, // above react-native-web Modals (9999)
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
