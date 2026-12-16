import UIKit

// iOS 26 and later end an app at launch when it has no UIScene lifecycle
// (UIApplicationSceneManifest). The storyboard named in the manifest creates the
// window and the Capacitor view controller; nothing else is needed here.
// Prayer notification taps go through UNUserNotificationCenter, not through scenes.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        // Intentionally empty: UIKit loads Main.storyboard for this scene.
    }
}
