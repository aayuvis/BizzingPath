import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        PagesViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

final class PagesViewController: CAPBridgeViewController {
    override func router() -> Router { PageRouter() }
}

/// Every screen is its own page (library/index.html). Capacitor alone would open the front page for all of them.
/// Lesson addresses have a dot in them (/lesson/IN-L0-0.3/), so the dot alone proves nothing.
struct PageRouter: Router {
    var basePath = ""

    func route(for path: String) -> String {
        if path.isEmpty || path == "/" { return basePath + "/index.html" }
        let last = path.split(separator: "/").last.map(String.init) ?? ""
        let named = last.range(of: "\\.[a-z][a-z0-9]*$", options: .regularExpression) != nil
        if named && !path.hasSuffix("/") { return basePath + path }
        return basePath + (path.hasSuffix("/") ? path : path + "/") + "index.html"
    }
}
