package com.example.campusconnect12;

import org.junit.Test;
import static org.junit.Assert.*;

public class MainActivityTest {

    @Test
    public void testActivityClassExists() {
        assertNotNull(MainActivity.class);
    }

    @Test
    public void testActivityClassIsPublic() {
        assertTrue(java.lang.reflect.Modifier.isPublic(
                MainActivity.class.getModifiers()
        ));
    }

}