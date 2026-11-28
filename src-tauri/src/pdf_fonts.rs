//! Read installed Arial faces for the user's own PDF publishing. No font redistribution.
use std::path::PathBuf;

pub fn read_arial(style: &str) -> Result<Vec<u8>, String> {
    let (file, mac) = match style {
        "normal" => ("arial.ttf", "Arial.ttf"),
        "bold" => ("arialbd.ttf", "Arial Bold.ttf"),
        "italics" => ("ariali.ttf", "Arial Italic.ttf"),
        "bolditalics" => ("arialbi.ttf", "Arial Bold Italic.ttf"),
        _ => return Err("Style Arial inconnu".into()),
    };
    let mut paths = Vec::<PathBuf>::new();
    #[cfg(target_os = "windows")]
    paths.push(
        std::env::var_os("WINDIR")
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from(r"C:\Windows"))
            .join("Fonts")
            .join(file),
    );
    #[cfg(target_os = "macos")]
    for dir in ["/System/Library/Fonts/Supplemental", "/Library/Fonts"] {
        paths.push(PathBuf::from(dir).join(mac));
    }
    #[cfg(target_os = "linux")]
    for dir in [
        "/usr/share/fonts/truetype/msttcorefonts",
        "/usr/local/share/fonts/msttcorefonts",
    ] {
        paths.push(PathBuf::from(dir).join(file));
        paths.push(PathBuf::from(dir).join(mac));
    }
    let _ = (file, mac, &mut paths);
    for path in paths {
        if let Ok(meta) = std::fs::metadata(&path) {
            if meta.is_file() && meta.len() <= 8 * 1024 * 1024 {
                if let Ok(bytes) = std::fs::read(path) {
                    return Ok(bytes);
                }
            }
        }
    }
    Err("Arial non installée : importez localement les quatre styles Arial.".into())
}

#[cfg(test)]
mod tests {
    #[test]
    fn rejects_paths_and_unknown_faces() {
        for value in ["../arial.ttf", "C:\\Windows", "", "ArialBlack"] {
            assert!(super::read_arial(value)
                .unwrap_err()
                .contains("Style Arial inconnu"));
        }
    }
}
