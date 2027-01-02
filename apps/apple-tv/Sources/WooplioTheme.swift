import SwiftUI

/// Unified Wooplio v1.1 Cinema Obsidian & Clear Liquid Glass Design Tokens for tvOS.
///
/// Follows Apple Human Interface Guidelines (`tvOS` & `liquid-glass.md`):
/// - Two-Layer Rule: Clear Liquid Glass is applied ONLY to floating navigation
///   and control bars; content surfaces use borderless Cinema Obsidian & matte charcoal.
/// - Zero orange, coral, green, mint, or fluorescent UI chrome.
/// - Focus & Primary CTAs use Pure Apple White (`#FFFFFF`) with `#0A0B0F` ink.
enum WooplioTheme {
    /// Deep OLED Cinema Obsidian canvas (`#0A0B0F`)
    static let bg = Color(red: 0.039, green: 0.043, blue: 0.059)
    /// Borderless matte charcoal content card (`#16181F`)
    static let surface = Color(red: 0.086, green: 0.094, blue: 0.122)
    /// Elevated charcoal hover/secondary surface (`#1E212B`)
    static let surfaceElevated = Color(red: 0.118, green: 0.129, blue: 0.169)
    /// Pure Apple White for primary focus, CTAs, and active indicators (`#FFFFFF`)
    static let pureWhite = Color.white
    /// Luminous platinum silver for secondary emphasis (`#E5E7EB`)
    static let platinum = Color(red: 0.898, green: 0.906, blue: 0.922)
    /// Primary off-white text (`#F5F6FA`)
    static let ink = Color(red: 0.961, green: 0.965, blue: 0.980)
    /// Dark obsidian ink rendered on Pure White CTAs (`#0A0B0F`)
    static let inkOnWhite = Color(red: 0.039, green: 0.043, blue: 0.059)
    /// Muted pewter secondary text (`#9A9EA8`)
    static let muted = Color(red: 0.604, green: 0.620, blue: 0.659)
    /// Hairline specular rim (`rgba(255,255,255,0.16)`)
    static let glassBorder = Color.white.opacity(0.16)

    // Semantic compatibility aliases mapped to Cinema Obsidian monochrome palette
    static let accent = pureWhite
    static let coral = pureWhite
    static let mint = platinum
}

/// Applies native tvOS 26 Clear Liquid Glass to floating navigation bars and HUD pills,
/// automatically degrading to `.ultraThinMaterial` on earlier tvOS versions and to
/// a solid high-contrast charcoal capsule when Reduce Transparency is enabled.
struct WooplioLiquidGlassCapsuleModifier: ViewModifier {
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    func body(content: Content) -> some View {
        if reduceTransparency {
            content
                .background(WooplioTheme.surfaceElevated, in: Capsule())
                .overlay(Capsule().stroke(WooplioTheme.glassBorder, lineWidth: 1))
        } else {
            #if os(tvOS)
            if #available(tvOS 26.0, *) {
                content
                    .glassEffect(.regular.interactive(), in: Capsule())
            } else {
                content
                    .background(.ultraThinMaterial, in: Capsule())
                    .overlay(Capsule().stroke(WooplioTheme.glassBorder, lineWidth: 1))
            }
            #else
            content
                .background(.ultraThinMaterial, in: Capsule())
                .overlay(Capsule().stroke(WooplioTheme.glassBorder, lineWidth: 1))
            #endif
        }
    }
}

extension View {
    func wooplioLiquidGlassCapsule() -> some View {
        modifier(WooplioLiquidGlassCapsuleModifier())
    }
}
