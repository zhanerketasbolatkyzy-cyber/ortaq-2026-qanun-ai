import asyncio
import sys
import warnings

# Psycopg rejects Windows' Proactor loop. Set the selector policy before pytest
# creates a loop and before the app opens a connection.
if sys.platform == "win32":
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", DeprecationWarning)
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
