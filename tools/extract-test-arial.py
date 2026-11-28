"""Read the original CAB with system libarchive; never execute the installer."""
import ctypes as c
import ctypes.util
import pathlib
import sys

lib = c.CDLL(ctypes.util.find_library("archive"))
lib.archive_read_new.restype = c.c_void_p
for name in ("archive_read_support_filter_all", "archive_read_support_format_all", "archive_read_free"):
    getattr(lib, name).argtypes = [c.c_void_p]
lib.archive_read_open_filename.argtypes = [c.c_void_p, c.c_char_p, c.c_size_t]
lib.archive_read_next_header.argtypes = [c.c_void_p, c.POINTER(c.c_void_p)]
lib.archive_entry_pathname.argtypes = [c.c_void_p]
lib.archive_entry_pathname.restype = c.c_char_p
lib.archive_read_data.argtypes = [c.c_void_p, c.c_void_p, c.c_size_t]
lib.archive_read_data.restype = c.c_ssize_t
archive = lib.archive_read_new()
lib.archive_read_support_filter_all(archive)
lib.archive_read_support_format_all(archive)
folder = pathlib.Path(sys.argv[2])
wanted = {"arial.ttf", "arialbd.ttf", "ariali.ttf", "arialbi.ttf"}
try:
    if lib.archive_read_open_filename(archive, sys.argv[1].encode(), 65536) != 0:
        raise RuntimeError("Cannot open private Arial test package")
    entry = c.c_void_p()
    while True:
        status = lib.archive_read_next_header(archive, c.byref(entry))
        if status == 1:
            break
        if status < 0:
            raise RuntimeError("Invalid CAB entry")
        name = pathlib.Path(lib.archive_entry_pathname(entry).decode()).name
        if name.lower() not in wanted:
            continue
        data = bytearray()
        buf = c.create_string_buffer(65536)
        while True:
            size = lib.archive_read_data(archive, buf, len(buf))
            if size == 0:
                break
            if size < 0:
                raise RuntimeError("CAB extraction failed")
            data.extend(buf.raw[:size])
        (folder / name).write_bytes(data)
finally:
    lib.archive_read_free(archive)
