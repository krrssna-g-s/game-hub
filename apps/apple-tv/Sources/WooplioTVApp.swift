import SwiftUI

@main
struct WooplioTVApp: App {
    @StateObject private var socket = WooplioSocketClient()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(socket)
                .preferredColorScheme(.dark)
                .onAppear {
                    socket.connect()
                }
        }
    }
}

enum WooplioTheme {
    static let bg = Color(red: 0.067, green: 0.059, blue: 0.055)         // #110F0E
    static let surface = Color(red: 0.133, green: 0.125, blue: 0.122)  // #22201F
    static let accent = Color(red: 0.871, green: 0.824, blue: 0.784)   // #DED2C8
    static let coral = Color(red: 0.949, green: 0.463, blue: 0.345)    // #F27658
    static let mint = Color(red: 0.620, green: 0.890, blue: 0.753)     // #9EE3C0
    static let ink = Color(red: 0.906, green: 0.882, blue: 0.875)      // #E7E1DF
    static let muted = Color(red: 0.796, green: 0.773, blue: 0.765)    // #CBC5C3
}
